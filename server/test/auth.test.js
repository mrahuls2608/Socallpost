import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, signup } from './helpers.js';

describe('auth', () => {
  it('registers, logs in and returns the profile', async () => {
    const u = await signup('Asha');
    expect(u.user.name).toBe('Asha');
    expect(u.user.passwordHash).toBeUndefined();
    const login = await request(app).post('/api/auth/login').send({ email: u.email, password: 'Passw0rd!' });
    expect(login.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(me.body.user.email).toBe(u.email);
  });

  it('rejects duplicate emails, weak passwords and wrong passwords', async () => {
    const u = await signup();
    expect((await request(app).post('/api/auth/register').send({ name: 'x', email: u.email, password: 'Passw0rd!' })).status).toBe(409);
    expect((await request(app).post('/api/auth/register').send({ name: 'x', email: 'a@b.co', password: 'short' })).status).toBe(400);
    expect((await request(app).post('/api/auth/register').send({ name: 'x', email: 'a@b.co', password: 'onlyletters' })).status).toBe(400);
    const bad = await request(app).post('/api/auth/login').send({ email: u.email, password: 'Wr0ngpass' });
    expect(bad.status).toBe(401);
    const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'Wr0ngpass' });
    expect(unknown.status).toBe(401);
    expect(unknown.body.error).toBe(bad.body.error);
  });

  it('rotates refresh tokens and revokes the family when an old one is reused', async () => {
    const u = await signup();
    const r1 = await request(app).post('/api/auth/refresh').send({ refreshToken: u.refreshToken });
    expect(r1.status).toBe(200);
    expect(r1.body.refreshToken).not.toBe(u.refreshToken);
    // Reusing the first token is treated as theft: it fails and kills the newer token too.
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken: u.refreshToken })).status).toBe(401);
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken: r1.body.refreshToken })).status).toBe(401);
  });

  it('logs out by revoking the refresh token', async () => {
    const u = await signup();
    expect((await request(app).post('/api/auth/logout').send({ refreshToken: u.refreshToken })).status).toBe(204);
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken: u.refreshToken })).status).toBe(401);
  });

  it('requires a valid bearer token on /api routes', async () => {
    expect((await request(app).get('/api/pages')).status).toBe(401);
    expect((await request(app).get('/api/pages').set('Authorization', 'Bearer nope')).status).toBe(401);
  });

  it('deletes the account and everything it owns', async () => {
    const u = await signup();
    const page = (await u.api.post('/api/pages', { name: 'Gone soon' })).body.page;
    expect((await u.api.delete('/api/auth/me', { password: 'wrong1234' })).status).toBe(401);
    expect((await u.api.delete('/api/auth/me', { password: 'Passw0rd!' })).status).toBe(204);
    const { Page } = await import('../src/models/Page.js');
    expect(await Page.findById(page.id)).toBeNull();
    expect((await request(app).post('/api/auth/login').send({ email: u.email, password: 'Passw0rd!' })).status).toBe(401);
  });
});
