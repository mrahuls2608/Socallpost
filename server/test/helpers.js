import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();
let n = 0;

export async function signup(name = 'Tester') {
  const email = `user${Date.now()}${n++}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'Passw0rd!' });
  if (res.status !== 201) throw new Error(`signup failed ${res.status} ${JSON.stringify(res.body)}`);
  const auth = { Authorization: `Bearer ${res.body.accessToken}` };
  const api = {
    get: (p) => request(app).get(p).set(auth),
    post: (p, b) => request(app).post(p).set(auth).send(b),
    patch: (p, b) => request(app).patch(p).set(auth).send(b),
    delete: (p, b) => request(app).delete(p).set(auth).send(b),
  };
  return { ...res.body, email, api };
}

export const APP_REDIRECT = 'socallpost://oauth';

// Runs the full demo OAuth flow for a platform and returns the app redirect URL.
export async function linkDemo(user, pageId, platform, handle = `brand_${platform}`, appRedirect = APP_REDIRECT) {
  const start = await user.api.post(`/api/pages/${pageId}/connect/${platform}`, { appRedirect });
  if (start.status !== 200) throw new Error(`connect failed ${start.status} ${JSON.stringify(start.body)}`);
  const url = new URL(start.body.authUrl);
  const state = url.searchParams.get('state');
  const consent = await request(app).get(url.pathname + url.search);
  if (consent.status !== 200) throw new Error(`consent page ${consent.status}`);
  const approve = await request(app).post(url.pathname).type('form').send({ state, handle, action: 'approve' });
  const cb = await request(app).get(approve.headers.location);
  return { state, redirect: new URL(cb.headers.location), start, consent, approve, cb };
}
