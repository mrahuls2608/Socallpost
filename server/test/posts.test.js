import { describe, it, expect } from 'vitest';
import { signup, linkDemo } from './helpers.js';
import { runDuePosts } from '../src/services/scheduler.js';
import { Post } from '../src/models/Post.js';

const IMG = 'https://images.example.com/cake.jpg';
const VID = 'https://videos.example.com/clip.mp4';

async function linkedPage(platforms = ['instagram', 'youtube', 'linkedin', 'x']) {
  const u = await signup();
  const page = (await u.api.post('/api/pages', { name: 'Brand' })).body.page;
  for (const p of platforms) await linkDemo(u, page.id, p);
  return { u, page };
}

describe('posts', () => {
  it('publishes immediately to several platforms', async () => {
    const { u, page } = await linkedPage(['linkedin', 'x']);
    const res = await u.api.post('/api/posts', { pageId: page.id, platforms: ['linkedin', 'x'], content: { text: 'Hello world' }, mode: 'now' });
    expect(res.status).toBe(201);
    expect(res.body.post.status).toBe('published');
    expect(res.body.post.targets.every((t) => t.status === 'published' && t.externalId)).toBe(true);
  });

  it('applies each platform rule', async () => {
    const { u, page } = await linkedPage();
    const send = (platforms, content) => u.api.post('/api/posts', { pageId: page.id, platforms, content, mode: 'now' });

    expect((await send(['x'], { text: 'a'.repeat(281) })).body.error).toMatch(/X: text is 281/);
    expect((await send(['instagram'], { text: 'no picture' })).body.error).toMatch(/Instagram: a image or video URL is required/);
    expect((await send(['youtube'], { text: 'desc', mediaUrl: VID, mediaType: 'video' })).body.error).toMatch(/title is required/);
    expect((await send(['youtube'], { text: 'desc', mediaUrl: IMG, mediaType: 'image', title: 't' })).body.error).toMatch(/must be video/);
    expect((await send(['linkedin'], { text: '' })).body.error).toMatch(/text is required/);
    expect((await send(['x'], { text: 'hi', mediaUrl: 'http://insecure.example/a.jpg', mediaType: 'image' })).status).toBe(400);
    expect((await send(['x'], { text: 'hi', mediaUrl: IMG })).body.error).toMatch(/image or a video/);

    const ok = await send(['instagram', 'youtube'], { text: 'Our new cake', title: 'Cake time', mediaUrl: VID, mediaType: 'video' });
    expect(ok.status).toBe(201);
    expect(ok.body.post.status).toBe('published');
  });

  it('refuses platforms that are not linked to the page', async () => {
    const { u, page } = await linkedPage(['x']);
    const res = await u.api.post('/api/posts', { pageId: page.id, platforms: ['linkedin'], content: { text: 'hi' }, mode: 'now' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/no account is linked/);
  });

  it('schedules a post and the scheduler publishes it when due', async () => {
    const { u, page } = await linkedPage(['x']);
    const when = new Date(Date.now() + 3600_000).toISOString();
    const res = await u.api.post('/api/posts', { pageId: page.id, platforms: ['x'], content: { text: 'Later' }, mode: 'schedule', scheduledAt: when });
    expect(res.status).toBe(201);
    expect(res.body.post.status).toBe('scheduled');

    expect(await runDuePosts(new Date())).toBe(0);
    expect(await runDuePosts(new Date(Date.now() + 2 * 3600_000))).toBeGreaterThanOrEqual(1);
    const after = await u.api.get(`/api/posts/${res.body.post.id}`);
    expect(after.body.post.status).toBe('published');

    const past = await u.api.post('/api/posts', { pageId: page.id, platforms: ['x'], content: { text: 'x' }, mode: 'schedule', scheduledAt: '2020-01-01T00:00:00Z' });
    expect(past.status).toBe(400);
  });

  it('saves drafts, edits them and publishes later', async () => {
    const { u, page } = await linkedPage(['x', 'linkedin']);
    const draft = await u.api.post('/api/posts', { pageId: page.id, platforms: ['x'], content: { text: '' }, mode: 'draft' });
    expect(draft.body.post.status).toBe('draft');
    const id = draft.body.post.id;
    const edited = await u.api.patch(`/api/posts/${id}`, { platforms: ['x', 'linkedin'], content: { text: 'Ready now' }, mode: 'draft' });
    expect(edited.body.post.targets).toHaveLength(2);
    const pub = await u.api.post(`/api/posts/${id}/publish`);
    expect(pub.body.post.status).toBe('published');
    expect((await u.api.post(`/api/posts/${id}/publish`)).status).toBe(409);
    expect((await u.api.patch(`/api/posts/${id}`, { platforms: ['x'], content: { text: 'nope' }, mode: 'draft' })).status).toBe(409);
  });

  it('marks failed targets and retries only those', async () => {
    const { u, page } = await linkedPage(['x', 'linkedin']);
    const { demoProvider } = await import('../src/providers/demo.js');
    const providers = await import('../src/providers/index.js');
    const linkedinDemo = providers.providerForAccount({ demo: true, platform: 'linkedin' });
    const original = linkedinDemo.publish;
    linkedinDemo.publish = async () => {
      throw new Error('linkedin: 503 service unavailable');
    };
    const res = await u.api.post('/api/posts', { pageId: page.id, platforms: ['x', 'linkedin'], content: { text: 'Partly' }, mode: 'now' });
    expect(res.body.post.status).toBe('partial');
    const failed = res.body.post.targets.find((t) => t.platform === 'linkedin');
    expect(failed.status).toBe('failed');
    expect(failed.error).toMatch(/503/);
    const xId = res.body.post.targets.find((t) => t.platform === 'x').externalId;

    linkedinDemo.publish = original;
    const retry = await u.api.post(`/api/posts/${res.body.post.id}/publish`);
    expect(retry.body.post.status).toBe('published');
    expect(retry.body.post.targets.find((t) => t.platform === 'x').externalId).toBe(xId);
    expect(demoProvider).toBeTypeOf('function');
  });

  it('lists, filters and deletes posts, and keeps them private', async () => {
    const { u, page } = await linkedPage(['x']);
    await u.api.post('/api/posts', { pageId: page.id, platforms: ['x'], content: { text: 'one' }, mode: 'draft' });
    const two = await u.api.post('/api/posts', { pageId: page.id, platforms: ['x'], content: { text: 'two' }, mode: 'now' });
    expect((await u.api.get(`/api/posts?pageId=${page.id}`)).body.posts).toHaveLength(2);
    expect((await u.api.get('/api/posts?status=draft')).body.posts).toHaveLength(1);

    const other = await signup();
    expect((await other.api.get(`/api/posts/${two.body.post.id}`)).status).toBe(404);
    expect((await other.api.get('/api/posts')).body.posts).toHaveLength(0);
    expect((await other.api.post('/api/posts', { pageId: page.id, platforms: ['x'], content: { text: 'x' }, mode: 'now' })).status).toBe(404);

    expect((await u.api.delete(`/api/posts/${two.body.post.id}`)).status).toBe(204);
    expect(await Post.findById(two.body.post.id)).toBeNull();
  });

  it('removes a platform from scheduled posts when its account is unlinked', async () => {
    const { u, page } = await linkedPage(['x', 'linkedin']);
    const when = new Date(Date.now() + 3600_000).toISOString();
    const post = (await u.api.post('/api/posts', { pageId: page.id, platforms: ['x', 'linkedin'], content: { text: 'hi' }, mode: 'schedule', scheduledAt: when })).body.post;
    const xAccount = post.targets.find((t) => t.platform === 'x').accountId;
    await u.api.delete(`/api/accounts/${xAccount}`);
    const after = (await u.api.get(`/api/posts/${post.id}`)).body.post;
    expect(after.targets.map((t) => t.platform)).toEqual(['linkedin']);
  });

  it('summarises everything on the dashboard', async () => {
    const { u, page } = await linkedPage(['x', 'instagram']);
    await u.api.post('/api/posts', { pageId: page.id, platforms: ['x'], content: { text: 'done' }, mode: 'now' });
    const d = (await u.api.get('/api/dashboard')).body;
    expect(d.pages).toBe(1);
    expect(d.linkedAccounts).toBe(2);
    expect(d.byPlatform.x.accounts).toBe(1);
    expect(d.posts.published).toBe(1);
    expect(d.totalFollowers).toBeGreaterThan(0);
    expect(d.recent).toHaveLength(1);
  });
});

describe('post content from the app', () => {
  it('accepts mediaType null when there is no media', async () => {
    const u = await signup();
    const page = (await u.api.post('/api/pages', { name: 'P' })).body.page;
    await linkDemo(u, page.id, 'x');
    const res = await u.api.post('/api/posts', { pageId: page.id, platforms: ['x'], content: { text: 'hi', mediaType: null }, mode: 'now' });
    expect(res.status).toBe(201);
    expect(res.body.post.status).toBe('published');
  });
});
