// YouTube Data API v3 with Google OAuth 2.0.
// Docs: https://developers.google.com/youtube/v3/guides/uploading_a_video
import { config } from '../config.js';
import { request, downloadMedia, ProviderError } from './http.js';

const P = 'youtube';
const cfg = () => config.providers.youtube;

export const youtube = {
  platform: P,
  usesPkce: true,
  scopes: ['https://www.googleapis.com/auth/youtube.readonly', 'https://www.googleapis.com/auth/youtube.upload'],
  isConfigured: () => Boolean(cfg().clientId && cfg().clientSecret),

  authorizeUrl({ state, redirectUri, codeChallenge }) {
    const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    u.search = new URLSearchParams({
      client_id: cfg().clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: this.scopes.join(' '),
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    return u.toString();
  },

  async exchangeCode({ code, redirectUri, codeVerifier }) {
    const { data } = await request(P, 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      form: { code, client_id: cfg().clientId, client_secret: cfg().clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code', code_verifier: codeVerifier },
    });
    return { accessToken: data.access_token, refreshToken: data.refresh_token, expiresIn: data.expires_in, scopes: (data.scope || '').split(' ') };
  },

  async refresh({ refreshToken }) {
    const { data } = await request(P, 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      form: { client_id: cfg().clientId, client_secret: cfg().clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' },
    });
    return { accessToken: data.access_token, refreshToken: data.refresh_token, expiresIn: data.expires_in };
  },

  async fetchProfile({ accessToken }) {
    const { data } = await request(P, 'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const ch = data.items?.[0];
    if (!ch) throw new ProviderError(P, 'this Google account has no YouTube channel');
    const thumbs = ch.snippet.thumbnails || {};
    return {
      externalId: ch.id,
      username: ch.snippet.customUrl || ch.id,
      displayName: ch.snippet.title,
      avatarUrl: (thumbs.medium || thumbs.default)?.url,
      profileUrl: ch.snippet.customUrl ? `https://www.youtube.com/${ch.snippet.customUrl}` : `https://www.youtube.com/channel/${ch.id}`,
      stats: {
        followers: ch.statistics.hiddenSubscriberCount ? undefined : Number(ch.statistics.subscriberCount),
        posts: Number(ch.statistics.videoCount),
        views: Number(ch.statistics.viewCount),
      },
    };
  },

  // Resumable upload: create the session with metadata, then PUT the video bytes.
  async publish({ accessToken, content }) {
    const media = await downloadMedia(P, content.mediaUrl);
    const init = await request(P, 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'X-Upload-Content-Type': media.contentType.startsWith('video/') ? media.contentType : 'video/*',
        'X-Upload-Content-Length': String(media.buffer.length),
      },
      json: {
        snippet: { title: content.title, description: content.text || '' },
        status: { privacyStatus: process.env.YOUTUBE_PRIVACY_STATUS || 'public', selfDeclaredMadeForKids: false },
      },
    });
    const uploadUrl = init.headers.get('location');
    if (!uploadUrl) throw new ProviderError(P, 'upload session was not created');
    const { data } = await request(P, uploadUrl, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': media.contentType },
      body: media.buffer,
    });
    return { externalId: data.id, url: `https://www.youtube.com/watch?v=${data.id}` };
  },
};
