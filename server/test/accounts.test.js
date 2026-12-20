import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, signup, linkDemo, APP_REDIRECT } from './helpers.js';
import { SocialAccount } from '../src/models/SocialAccount.js';

async function setup() {
  const u = await signup();
  const page = (await u.api.post('/api/pages', { name: 'Brand' })).body.page;
  return { u, page };
}

describe('linking social accounts (demo mode)', () => {
  it('reports platform availability', async () => {
    const { u } = await setup();
    const res = await u.api.get('/api/platforms');
    expect(res.body.platforms.map((p) => p.platform)).toEqual(['instagram', 'youtube', 'linkedin', 'x']);
    expect(res.body.platforms.every((p) => p.mode === 'demo')).toBe(true);
  });

  it('lets the demo sign-in form redirect back to the app', async () => {
    // Browsers check form-action on every redirect after the form is sent; the last one goes to the app.
    const { u, page } = await setup();
    const app1 = await linkDemo(u, page.id, 'x');
    expect(app1.consent.headers['content-security-policy']).toMatch(/form-action 'self' socallpost:(;|$)/);
    const web = await linkDemo(u, page.id, 'linkedin', 'web', 'http://localhost:8081/oauth');
    expect(web.consent.headers['content-security-policy']).toMatch(/form-action 'self' http:\/\/localhost:8081(;|$)/);
    expect(web.redirect.origin).toBe('http://localhost:8081');
  });

  it('links all four platforms to a page and sends the user back to the app', async () => {
    const { u, page } = await setup();
    for (const platform of ['instagram', 'youtube', 'linkedin', 'x']) {
      const { redirect } = await linkDemo(u, page.id, platform);
      expect(redirect.protocol).toBe('socallpost:');
      expect(redirect.searchParams.get('status')).toBe('success');
      expect(redirect.searchParams.get('network')).toBe(platform);
      expect(redirect.searchParams.get('pageId')).toBe(page.id);
    }
    const full = (await u.api.get(`/api/pages/${page.id}`)).body.page;
    expect(full.accounts.map((a) => a.platform).sort()).toEqual(['instagram', 'linkedin', 'x', 'youtube']);
    const ig = full.accounts.find((a) => a.platform === 'instagram');
    expect(ig.username).toBe('brand_instagram');
    expect(ig.demo).toBe(true);
    expect(ig.stats.followers).toBeGreaterThan(0);
    // Tokens never reach the client.
    expect(JSON.stringify(full)).not.toMatch(/demo-access|accessToken|refreshToken/);
  });

  it('stores platform tokens encrypted', async () => {
    const { u, page } = await setup();
    await linkDemo(u, page.id, 'x');
    const raw = await SocialAccount.findOne({ page: page.id }).select('+accessTokenEnc +refreshTokenEnc').lean();
    expect(raw.accessTokenEnc).toBeTruthy();
    expect(raw.accessTokenEnc).not.toContain('demo-access');
    const doc = await SocialAccount.findById(raw._id).select('+accessTokenEnc +refreshTokenEnc');
    expect(doc.getTokens().accessToken).toMatch(/^demo-access-/);
  });

  it('replaces the account when the same platform is linked again', async () => {
    const { u, page } = await setup();
    await linkDemo(u, page.id, 'linkedin', 'first');
    await linkDemo(u, page.id, 'linkedin', 'second');
    const accounts = (await u.api.get(`/api/pages/${page.id}`)).body.page.accounts;
    expect(accounts).toHaveLength(1);
    expect(accounts[0].username).toBe('second');
  });

  it('rejects app redirects that are not allowed (open redirect protection)', async () => {
    const { u, page } = await setup();
    const res = await u.api.post(`/api/pages/${page.id}/connect/x`, { appRedirect: 'https://evil.example/steal' });
    expect(res.status).toBe(400);
  });

  it("cannot start linking on another user's page or an unknown platform", async () => {
    const { page } = await setup();
    const other = await signup();
    expect((await other.api.post(`/api/pages/${page.id}/connect/x`, { appRedirect: APP_REDIRECT })).status).toBe(404);
    expect((await other.api.post(`/api/pages/${page.id}/connect/tiktok`, { appRedirect: APP_REDIRECT })).status).toBe(404);
  });

  it('refuses to replay a used or unknown OAuth state', async () => {
    const { u, page } = await setup();
    const { approve } = await linkDemo(u, page.id, 'youtube');
    const replay = await request(app).get(approve.headers.location);
    expect(replay.status).toBe(400);
    expect((await request(app).get('/oauth/callback/youtube?code=abc&state=forged')).status).toBe(400);
  });

  it('returns an error to the app when the user cancels', async () => {
    const { u, page } = await setup();
    const start = await u.api.post(`/api/pages/${page.id}/connect/instagram`, { appRedirect: APP_REDIRECT });
    const url = new URL(start.body.authUrl);
    const deny = await request(app).post(url.pathname).type('form').send({ state: url.searchParams.get('state'), action: 'deny' });
    const cb = await request(app).get(deny.headers.location);
    const back = new URL(cb.headers.location);
    expect(back.searchParams.get('status')).toBe('error');
    expect((await u.api.get(`/api/pages/${page.id}`)).body.page.accounts).toHaveLength(0);
  });

  it('escapes user input on the demo consent page', async () => {
    const { u, page } = await setup();
    const start = await u.api.post(`/api/pages/${page.id}/connect/x`, { appRedirect: APP_REDIRECT });
    const url = new URL(start.body.authUrl);
    const html = (await request(app).get(`${url.pathname}?state=${encodeURIComponent('"><script>alert(1)</script>')}`)).text;
    expect(html).not.toContain('<script>');
  });

  it('syncs and unlinks an account', async () => {
    const { u, page } = await setup();
    const { redirect } = await linkDemo(u, page.id, 'x');
    const id = redirect.searchParams.get('accountId');
    const synced = await u.api.post(`/api/accounts/${id}/sync`);
    expect(synced.status).toBe(200);
    expect(synced.body.account.lastSyncedAt).toBeTruthy();
    const other = await signup();
    expect((await other.api.delete(`/api/accounts/${id}`)).status).toBe(404);
    expect((await u.api.delete(`/api/accounts/${id}`)).status).toBe(204);
    expect((await u.api.get(`/api/pages/${page.id}`)).body.page.accounts).toHaveLength(0);
  });
});
