// Instagram API with Instagram Login (professional accounts: Business or Creator).
// Docs: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login
import { config } from '../config.js';
import { request, ProviderError, sleep } from './http.js';

const P = 'instagram';
const cfg = () => config.providers.instagram;
const graph = (path) => `https://graph.instagram.com/${cfg().graphVersion}${path}`;

export const instagram = {
  platform: P,
  usesPkce: false,
  scopes: ['instagram_business_basic', 'instagram_business_content_publish'],
  isConfigured: () => Boolean(cfg().clientId && cfg().clientSecret),

  authorizeUrl({ state, redirectUri }) {
    const u = new URL('https://www.instagram.com/oauth/authorize');
    u.search = new URLSearchParams({
      client_id: cfg().clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: this.scopes.join(','),
      state,
    });
    return u.toString();
  },

  async exchangeCode({ code, redirectUri }) {
    const { data } = await request(P, 'https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      form: { client_id: cfg().clientId, client_secret: cfg().clientSecret, grant_type: 'authorization_code', redirect_uri: redirectUri, code },
    });
    const short = data.data?.[0] ?? data;
    // Swap the 1-hour token for a 60-day token.
    const long = await request(P, `https://graph.instagram.com/access_token?${new URLSearchParams({
      grant_type: 'ig_exchange_token',
      client_secret: cfg().clientSecret,
      access_token: short.access_token,
    })}`);
    return { accessToken: long.data.access_token, expiresIn: long.data.expires_in, scopes: this.scopes };
  },

  // Long-lived Instagram tokens are refreshed with themselves (valid once at least 24h old).
  async refresh({ accessToken }) {
    const { data } = await request(P, `https://graph.instagram.com/refresh_access_token?${new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: accessToken })}`);
    return { accessToken: data.access_token, expiresIn: data.expires_in };
  },
  refreshUsesAccessToken: true,

  async fetchProfile({ accessToken }) {
    const fields = 'user_id,username,name,profile_picture_url,followers_count,follows_count,media_count';
    const { data } = await request(P, `${graph('/me')}?${new URLSearchParams({ fields, access_token: accessToken })}`);
    return {
      externalId: String(data.user_id || data.id),
      username: data.username,
      displayName: data.name || data.username,
      avatarUrl: data.profile_picture_url,
      profileUrl: `https://www.instagram.com/${data.username}/`,
      stats: { followers: data.followers_count, following: data.follows_count, posts: data.media_count },
    };
  },

  async publish({ accessToken, account, content }) {
    const igId = account.externalId;
    const isVideo = content.mediaType === 'video';
    const params = { caption: content.text || '', access_token: accessToken };
    if (isVideo) Object.assign(params, { media_type: 'REELS', video_url: content.mediaUrl });
    else params.image_url = content.mediaUrl;

    const container = await request(P, graph(`/${igId}/media`), { method: 'POST', form: params });
    const creationId = container.data.id;

    // Video containers are processed asynchronously; wait until ready (up to ~5 minutes).
    if (isVideo) {
      for (let i = 0; ; i++) {
        const s = await request(P, `${graph(`/${creationId}`)}?${new URLSearchParams({ fields: 'status_code,status', access_token: accessToken })}`);
        if (s.data.status_code === 'FINISHED') break;
        if (s.data.status_code === 'ERROR' || s.data.status_code === 'EXPIRED') throw new ProviderError(P, `video processing failed: ${s.data.status || s.data.status_code}`);
        if (i >= 60) throw new ProviderError(P, 'video processing timed out');
        await sleep(5000);
      }
    }

    const published = await request(P, graph(`/${igId}/media_publish`), { method: 'POST', form: { creation_id: creationId, access_token: accessToken } });
    const mediaId = published.data.id;
    let url;
    try {
      const m = await request(P, `${graph(`/${mediaId}`)}?${new URLSearchParams({ fields: 'permalink', access_token: accessToken })}`);
      url = m.data.permalink;
    } catch {
      /* permalink is optional */
    }
    return { externalId: mediaId, url };
  },
};
