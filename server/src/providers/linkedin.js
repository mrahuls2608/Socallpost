// LinkedIn: Sign In with LinkedIn (OpenID Connect) + Share on LinkedIn (Posts API).
// Docs: https://learn.microsoft.com/linkedin/consumer/integrations/self-serve/share-on-linkedin
import { config } from '../config.js';
import { request, downloadMedia, ProviderError } from './http.js';

const P = 'linkedin';
const cfg = () => config.providers.linkedin;
const restHeaders = (accessToken) => ({
  Authorization: `Bearer ${accessToken}`,
  'LinkedIn-Version': cfg().apiVersion,
  'X-Restli-Protocol-Version': '2.0.0',
});

export const linkedin = {
  platform: P,
  usesPkce: false,
  scopes: ['openid', 'profile', 'email', 'w_member_social'],
  isConfigured: () => Boolean(cfg().clientId && cfg().clientSecret),

  authorizeUrl({ state, redirectUri }) {
    const u = new URL('https://www.linkedin.com/oauth/v2/authorization');
    u.search = new URLSearchParams({ response_type: 'code', client_id: cfg().clientId, redirect_uri: redirectUri, state, scope: this.scopes.join(' ') });
    return u.toString();
  },

  async exchangeCode({ code, redirectUri }) {
    const { data } = await request(P, 'https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      form: { grant_type: 'authorization_code', code, client_id: cfg().clientId, client_secret: cfg().clientSecret, redirect_uri: redirectUri },
    });
    return { accessToken: data.access_token, refreshToken: data.refresh_token, expiresIn: data.expires_in, scopes: (data.scope || '').split(/[ ,]/) };
  },

  // Only apps approved for programmatic refresh tokens receive one; others must reconnect after 60 days.
  async refresh({ refreshToken }) {
    const { data } = await request(P, 'https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      form: { grant_type: 'refresh_token', refresh_token: refreshToken, client_id: cfg().clientId, client_secret: cfg().clientSecret },
    });
    return { accessToken: data.access_token, refreshToken: data.refresh_token, expiresIn: data.expires_in };
  },

  async fetchProfile({ accessToken }) {
    const { data } = await request(P, 'https://api.linkedin.com/v2/userinfo', { headers: { Authorization: `Bearer ${accessToken}` } });
    return {
      externalId: data.sub,
      username: data.email || data.name,
      displayName: data.name,
      avatarUrl: data.picture,
      profileUrl: 'https://www.linkedin.com/in/me/',
      stats: {},
    };
  },

  async uploadImage(accessToken, author, mediaUrl) {
    const init = await request(P, 'https://api.linkedin.com/rest/images?action=initializeUpload', {
      method: 'POST',
      headers: restHeaders(accessToken),
      json: { initializeUploadRequest: { owner: author } },
    });
    const { uploadUrl, image } = init.data.value;
    const media = await downloadMedia(P, mediaUrl);
    await request(P, uploadUrl, { method: 'PUT', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': media.contentType }, body: media.buffer });
    return image;
  },

  async publish({ accessToken, account, content }) {
    const author = `urn:li:person:${account.externalId}`;
    let commentary = content.text || '';
    const post = {
      author,
      visibility: 'PUBLIC',
      distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
      lifecycleState: 'PUBLISHED',
      isReshareDisabledByAuthor: false,
    };
    if (content.mediaUrl && content.mediaType === 'image') {
      const imageUrn = await this.uploadImage(accessToken, author, content.mediaUrl);
      post.content = { media: { id: imageUrn, title: content.title || undefined } };
    } else if (content.mediaUrl) {
      // Video uploads need LinkedIn's multi-part flow; share the link instead.
      commentary = `${commentary}\n\n${content.mediaUrl}`.trim();
    }
    // Posts API "little text" format reserves these characters.
    post.commentary = commentary.replace(/([\\|{}@[\]()<>#*_~])/g, '\\$1');
    const res = await request(P, 'https://api.linkedin.com/rest/posts', { method: 'POST', headers: restHeaders(accessToken), json: post });
    const urn = res.headers.get('x-restli-id');
    if (!urn) throw new ProviderError(P, 'post was not created');
    return { externalId: urn, url: `https://www.linkedin.com/feed/update/${urn}/` };
  },
};
