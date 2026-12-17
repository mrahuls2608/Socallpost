// Creates a demo account with sample pages, linked demo accounts and posts, using the running API.
//   API_URL=http://localhost:4000 npm run seed:demo
// Requires demo mode (the default in development).
const API = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
const EMAIL = process.env.DEMO_EMAIL || 'demo@socallpost.app';
const PASSWORD = process.env.DEMO_PASSWORD || 'Demo12345';

async function call(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    redirect: 'manual',
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {}
  if (res.status >= 400) throw new Error(`${method} ${path} -> ${res.status} ${text}`);
  return data;
}

async function link(token, pageId, platform, handle) {
  const { authUrl } = await call('POST', `/api/pages/${pageId}/connect/${platform}`, { appRedirect: 'socallpost://oauth' }, token);
  const url = new URL(authUrl);
  const approve = await fetch(`${API}${url.pathname}`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ state: url.searchParams.get('state'), handle, action: 'approve' }),
  });
  await fetch(API + approve.headers.get('location'), { redirect: 'manual' });
}

const at = (days, hour) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

let session;
try {
  session = await call('POST', '/api/auth/register', { name: 'Santhi Swarup', email: EMAIL, password: PASSWORD });
} catch {
  session = await call('POST', '/api/auth/login', { email: EMAIL, password: PASSWORD });
  const { pages } = await call('GET', '/api/pages', null, session.accessToken);
  for (const p of pages) await call('DELETE', `/api/pages/${p.id}`, null, session.accessToken);
}
const t = session.accessToken;

const bakery = (await call('POST', '/api/pages', { name: 'Bloom Bakery', category: 'Food & drink', color: '#FF7675', description: 'Neighbourhood bakery. Fresh sourdough, seasonal cakes and a warm, friendly voice.' }, t)).page;
const tech = (await call('POST', '/api/pages', { name: 'Swarup Tech Talks', category: 'Personal brand', color: '#7C6CF2', description: 'Short, practical posts about building software products.' }, t)).page;
const studio = (await call('POST', '/api/pages', { name: 'Lumen Studio', category: 'Design agency', color: '#00B894' }, t)).page;

for (const p of ['instagram', 'youtube', 'linkedin', 'x']) await link(t, bakery.id, p, 'bloombakery');
for (const p of ['linkedin', 'youtube', 'x']) await link(t, tech.id, p, 'swaruptech');
await link(t, studio.id, 'instagram', 'lumen.studio');

const IMG = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200';
const posts = [
  { pageId: bakery.id, platforms: ['instagram', 'x', 'linkedin'], content: { text: 'Fresh sourdough just came out of the oven 🥖 Come early, it goes fast!', mediaUrl: IMG, mediaType: 'image' }, mode: 'now' },
  { pageId: tech.id, platforms: ['linkedin', 'x'], content: { text: '3 things I wish I knew before shipping my first API: version from day one, log every request id, and write the error messages for humans.' }, mode: 'now' },
  { pageId: bakery.id, platforms: ['instagram', 'x'], content: { text: 'Christmas cake pre-orders open tomorrow at 9 AM 🎄 Limited batch this year.', mediaUrl: IMG, mediaType: 'image' }, mode: 'schedule', scheduledAt: at(1, 9) },
  { pageId: tech.id, platforms: ['youtube', 'linkedin'], content: { title: 'Building a social media scheduler in a weekend', text: 'Full walkthrough: OAuth for four platforms, a MongoDB scheduler, and a React Native app.', mediaUrl: 'https://videos.example.com/scheduler.mp4', mediaType: 'video' }, mode: 'schedule', scheduledAt: at(2, 18) },
  { pageId: bakery.id, platforms: ['linkedin'], content: { text: 'We are hiring a weekend baker! Early mornings, great coffee, lovely team.' }, mode: 'schedule', scheduledAt: at(3, 10) },
  { pageId: studio.id, platforms: ['instagram'], content: { text: 'New brand identity for a local coffee roaster. Swipe for the full system →' }, mode: 'draft' },
];
for (const p of posts) await call('POST', '/api/posts', p, t);

console.log(`Demo data ready. Sign in with ${EMAIL} / ${PASSWORD}`);
