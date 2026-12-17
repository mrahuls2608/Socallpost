// Real platform providers, tested against mocked platform responses (no network).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { config } from '../src/config.js';
import { instagram } from '../src/providers/instagram.js';
import { youtube } from '../src/providers/youtube.js';
import { linkedin } from '../src/providers/linkedin.js';
import { x } from '../src/providers/x.js';
import { encrypt, decrypt, pkcePair } from '../src/lib/crypto.js';
import { validateForPlatform } from '../src/lib/platforms.js';

let calls;
function mockFetch(routes) {
  calls = [];
  vi.stubGlobal('fetch', async (url, init = {}) => {
    const u = String(url);
    calls.push({ url: u, init });
    const route = routes.find(([m, re]) => (init.method || 'GET') === m && re.test(u));
    if (!route) throw new Error(`unexpected ${init.method || 'GET'} ${u}`);
    const [, , status, body, headers = {}] = route;
    return new Response(typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body), { status, headers });
  });
}

beforeEach(() => {
  Object.assign(config.providers.instagram, { clientId: 'ig-id', clientSecret: 'ig-secret' });
  Object.assign(config.providers.youtube, { clientId: 'g-id', clientSecret: 'g-secret' });
  Object.assign(config.providers.linkedin, { clientId: 'li-id', clientSecret: 'li-secret' });
  Object.assign(config.providers.x, { clientId: 'x-id', clientSecret: 'x-secret' });
});
afterEach(() => vi.unstubAllGlobals());

describe('crypto helpers', () => {
  it('round-trips encrypted tokens and detects tampering', () => {
    const enc = encrypt('secret-token');
    expect(enc).not.toContain('secret-token');
    expect(decrypt(enc)).toBe('secret-token');
    const [iv, tag, data] = enc.split('.');
    expect(() => decrypt([iv, tag, Buffer.from('x' + data).toString('base64')].join('.'))).toThrow();
  });
  it('makes valid PKCE pairs', () => {
    const { verifier, challenge } = pkcePair();
    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(challenge).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});

describe('platform rules', () => {
  it('flags problems per platform', () => {
    expect(validateForPlatform('x', { text: 'hi' })).toEqual([]);
    expect(validateForPlatform('instagram', { text: 'hi' })[0]).toMatch(/URL is required/);
    expect(validateForPlatform('youtube', { text: '', mediaUrl: 'https://a/v.mp4', mediaType: 'video', title: 't' })).toEqual([]);
  });
});

describe('authorize URLs', () => {
  const base = { state: 'st', redirectUri: 'https://api.example/oauth/callback/p', codeChallenge: 'ch' };
  it('builds each platform consent URL', () => {
    const ig = new URL(instagram.authorizeUrl(base));
    expect(ig.host).toBe('www.instagram.com');
    expect(ig.searchParams.get('scope')).toBe('instagram_business_basic,instagram_business_content_publish');
    const yt = new URL(youtube.authorizeUrl(base));
    expect(yt.searchParams.get('access_type')).toBe('offline');
    expect(yt.searchParams.get('code_challenge_method')).toBe('S256');
    const li = new URL(linkedin.authorizeUrl(base));
    expect(li.searchParams.get('scope')).toContain('w_member_social');
    const xu = new URL(x.authorizeUrl(base));
    expect(xu.searchParams.get('code_challenge')).toBe('ch');
    expect(xu.searchParams.get('scope')).toContain('offline.access');
  });
});

describe('Instagram', () => {
  it('exchanges the code for a long-lived token and publishes an image', async () => {
    mockFetch([
      ['POST', /api\.instagram\.com\/oauth\/access_token/, 200, { access_token: 'short', user_id: 17 }],
      ['GET', /graph\.instagram\.com\/access_token\?grant_type=ig_exchange_token/, 200, { access_token: 'long', expires_in: 5184000 }],
      ['POST', /\/17841\/media$/, 200, { id: 'container1' }],
      ['POST', /\/17841\/media_publish$/, 200, { id: 'media1' }],
      ['GET', /\/media1\?fields=permalink/, 200, { permalink: 'https://www.instagram.com/p/abc/' }],
    ]);
    const tokens = await instagram.exchangeCode({ code: 'c', redirectUri: 'r' });
    expect(tokens).toMatchObject({ accessToken: 'long', expiresIn: 5184000 });
    const res = await instagram.publish({ accessToken: 'long', account: { externalId: '17841' }, content: { text: 'Hi', mediaUrl: 'https://i/x.jpg', mediaType: 'image' } });
    expect(res).toEqual({ externalId: 'media1', url: 'https://www.instagram.com/p/abc/' });
    const body = new URLSearchParams(calls[2].init.body);
    expect(body.get('image_url')).toBe('https://i/x.jpg');
    expect(body.get('caption')).toBe('Hi');
  });

  it('turns platform errors into readable messages', async () => {
    mockFetch([['POST', /\/1\/media$/, 400, { error: { message: 'Invalid image URL' } }]]);
    await expect(instagram.publish({ accessToken: 't', account: { externalId: '1' }, content: { mediaUrl: 'https://i/x.jpg', mediaType: 'image' } })).rejects.toThrow(
      'instagram: 400 Invalid image URL',
    );
  });
});

describe('YouTube', () => {
  it('reads the channel and uploads a video with a resumable session', async () => {
    mockFetch([
      ['GET', /youtube\/v3\/channels/, 200, { items: [{ id: 'UC1', snippet: { title: 'Bakery TV', customUrl: '@bakerytv', thumbnails: { default: { url: 'https://t/a.jpg' } } }, statistics: { subscriberCount: '1200', videoCount: '40', viewCount: '99000' } }] }],
      ['GET', /videos\.example\/clip\.mp4/, 200, new Uint8Array([1, 2, 3]), { 'content-type': 'video/mp4' }],
      ['POST', /upload\/youtube\/v3\/videos\?uploadType=resumable/, 200, {}, { location: 'https://upload.example/session1' }],
      ['PUT', /upload\.example\/session1/, 200, { id: 'vid123' }],
    ]);
    const profile = await youtube.fetchProfile({ accessToken: 't' });
    expect(profile).toMatchObject({ externalId: 'UC1', username: '@bakerytv', stats: { followers: 1200, posts: 40, views: 99000 } });
    const res = await youtube.publish({ accessToken: 't', content: { title: 'Cake', text: 'desc', mediaUrl: 'https://videos.example/clip.mp4', mediaType: 'video' } });
    expect(res).toEqual({ externalId: 'vid123', url: 'https://www.youtube.com/watch?v=vid123' });
    expect(JSON.parse(calls[2].init.body).snippet.title).toBe('Cake');
    expect(calls[3].init.body.length).toBe(3);
  });
});

describe('LinkedIn', () => {
  it('publishes a text post as the member and escapes reserved characters', async () => {
    mockFetch([['POST', /api\.linkedin\.com\/rest\/posts/, 201, '', { 'x-restli-id': 'urn:li:share:42' }]]);
    const res = await linkedin.publish({ accessToken: 't', account: { externalId: 'abc' }, content: { text: 'We are #hiring (2 roles)' } });
    expect(res.url).toBe('https://www.linkedin.com/feed/update/urn:li:share:42/');
    const sent = JSON.parse(calls[0].init.body);
    expect(sent.author).toBe('urn:li:person:abc');
    expect(sent.commentary).toBe('We are \\#hiring \\(2 roles\\)');
    expect(calls[0].init.headers['LinkedIn-Version']).toBe(config.providers.linkedin.apiVersion);
  });
});

describe('X', () => {
  it('exchanges the code with PKCE and posts a tweet', async () => {
    mockFetch([
      ['POST', /api\.x\.com\/2\/oauth2\/token/, 200, { access_token: 'a', refresh_token: 'r', expires_in: 7200, scope: 'tweet.write users.read' }],
      ['POST', /api\.x\.com\/2\/tweets/, 201, { data: { id: '999' } }],
    ]);
    const t = await x.exchangeCode({ code: 'c', redirectUri: 'r', codeVerifier: 'v' });
    expect(t).toMatchObject({ accessToken: 'a', refreshToken: 'r', expiresIn: 7200 });
    expect(new URLSearchParams(calls[0].init.body).get('code_verifier')).toBe('v');
    expect(calls[0].init.headers.Authorization).toMatch(/^Basic /);
    const res = await x.publish({ accessToken: 'a', account: { username: 'bloom' }, content: { text: 'Hello' } });
    expect(res).toEqual({ externalId: '999', url: 'https://x.com/bloom/status/999' });
  });

  it('marks 401 responses as expired access', async () => {
    mockFetch([['POST', /api\.x\.com\/2\/tweets/, 401, { title: 'Unauthorized' }]]);
    const err = await x.publish({ accessToken: 'a', account: { username: 'b' }, content: { text: 'x' } }).catch((e) => e);
    expect(err.authExpired).toBe(true);
  });
});
