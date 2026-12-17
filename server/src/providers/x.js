// X (Twitter) API v2 with OAuth 2.0 Authorization Code + PKCE.
// Docs: https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/user-access-token
import { config } from '../config.js';
import { request, downloadMedia } from './http.js';

const P = 'x';
const cfg = () => config.providers.x;
const basic = () => (cfg().clientSecret ? { Authorization: `Basic ${Buffer.from(`${cfg().clientId}:${cfg().clientSecret}`).toString('base64')}` } : {});

export const x = {
  platform: P,
  usesPkce: true,
  scopes: ['tweet.read', 'tweet.write', 'users.read', 'media.write', 'offline.access'],
  isConfigured: () => Boolean(cfg().clientId),

  authorizeUrl({ state, redirectUri, codeChallenge }) {
    const u = new URL('https://x.com/i/oauth2/authorize');
    u.search = new URLSearchParams({
      response_type: 'code',
      client_id: cfg().clientId,
      redirect_uri: redirectUri,
      scope: this.scopes.join(' '),
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    return u.toString();
  },

  async exchangeCode({ code, redirectUri, codeVerifier }) {
    const { data } = await request(P, 'https://api.x.com/2/oauth2/token', {
      method: 'POST',
      headers: basic(),
      form: { code, grant_type: 'authorization_code', redirect_uri: redirectUri, code_verifier: codeVerifier, client_id: cfg().clientId },
    });
    return { accessToken: data.access_token, refreshToken: data.refresh_token, expiresIn: data.expires_in, scopes: (data.scope || '').split(' ') };
  },

  async refresh({ refreshToken }) {
    const { data } = await request(P, 'https://api.x.com/2/oauth2/token', {
      method: 'POST',
      headers: basic(),
      form: { refresh_token: refreshToken, grant_type: 'refresh_token', client_id: cfg().clientId },
    });
    return { accessToken: data.access_token, refreshToken: data.refresh_token, expiresIn: data.expires_in };
  },

  async fetchProfile({ accessToken }) {
    const { data } = await request(P, 'https://api.x.com/2/users/me?user.fields=profile_image_url,public_metrics', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const u = data.data;
    return {
      externalId: u.id,
      username: u.username,
      displayName: u.name,
      avatarUrl: u.profile_image_url,
      profileUrl: `https://x.com/${u.username}`,
      stats: { followers: u.public_metrics?.followers_count, following: u.public_metrics?.following_count, posts: u.public_metrics?.tweet_count },
    };
  },

  async uploadImage(accessToken, mediaUrl) {
    const media = await downloadMedia(P, mediaUrl);
    const form = new FormData();
    form.append('media', new Blob([media.buffer], { type: media.contentType }), 'image');
    form.append('media_category', 'tweet_image');
    const { data } = await request(P, 'https://api.x.com/2/media/upload', { method: 'POST', headers: { Authorization: `Bearer ${accessToken}` }, body: form });
    return data.data?.id || data.media_id_string;
  },

  async publish({ accessToken, account, content }) {
    const body = { text: content.text || '' };
    if (content.mediaUrl && content.mediaType === 'image') {
      body.media = { media_ids: [await this.uploadImage(accessToken, content.mediaUrl)] };
    } else if (content.mediaUrl) {
      // Video needs X's chunked upload; share the link instead when it fits.
      const withLink = `${body.text}\n${content.mediaUrl}`.trim();
      if (withLink.length <= 280) body.text = withLink;
    }
    const { data } = await request(P, 'https://api.x.com/2/tweets', { method: 'POST', headers: { Authorization: `Bearer ${accessToken}` }, json: body });
    const id = data.data.id;
    return { externalId: id, url: `https://x.com/${account.username}/status/${id}` };
  },
};
