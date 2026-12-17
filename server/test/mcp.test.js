import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, signup, linkDemo } from './helpers.js';

const rpc = (key, method, params = {}, id = 1) =>
  request(app)
    .post('/mcp')
    .set('Authorization', `Bearer ${key}`)
    .set('Accept', 'application/json, text/event-stream')
    .send({ jsonrpc: '2.0', id, method, params });

const call = async (key, name, args = {}) => {
  const res = await rpc(key, 'tools/call', { name, arguments: args });
  const r = res.body.result;
  return { isError: r.isError, data: r.isError ? r.content[0].text : JSON.parse(r.content[0].text) };
};

async function setup() {
  const u = await signup();
  const page = (await u.api.post('/api/pages', { name: 'Bloom Bakery' })).body.page;
  await linkDemo(u, page.id, 'x');
  await linkDemo(u, page.id, 'linkedin');
  const created = await u.api.post('/api/keys', { name: 'Claude' });
  return { u, page, key: created.body.key };
}

describe('API keys', () => {
  it('creates, lists and revokes keys; the full key is shown once', async () => {
    const { u, key } = await setup();
    expect(key).toMatch(/^sp_/);
    const list = (await u.api.get('/api/keys')).body.keys;
    expect(list).toHaveLength(1);
    expect(JSON.stringify(list)).not.toContain(key);
    // API keys work on the REST API but cannot manage keys.
    expect((await request(app).get('/api/pages').set('Authorization', `Bearer ${key}`)).status).toBe(200);
    expect((await request(app).get('/api/keys').set('Authorization', `Bearer ${key}`)).status).toBe(401);
    expect((await u.api.delete(`/api/keys/${list[0].id}`)).status).toBe(204);
    expect((await request(app).get('/api/pages').set('Authorization', `Bearer ${key}`)).status).toBe(401);
  });
});

describe('Claude MCP connector', () => {
  it('rejects requests without a valid key', async () => {
    expect((await rpc('sp_wrong', 'tools/list')).status).toBe(401);
    expect((await request(app).post('/mcp').send({})).status).toBe(401);
  });

  it('initializes and lists the tools', async () => {
    const { key } = await setup();
    const init = await rpc(key, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
    expect(init.status).toBe(200);
    expect(init.body.result.serverInfo.name).toBe('socallpost');
    const tools = (await rpc(key, 'tools/list')).body.result.tools.map((t) => t.name);
    expect(tools).toEqual(expect.arrayContaining(['list_pages', 'create_post', 'schedule_posts', 'publish_post', 'list_posts', 'get_dashboard']));
    const prompts = (await rpc(key, 'prompts/list')).body.result.prompts.map((p) => p.name);
    expect(prompts).toContain('content_plan');
  });

  it('lets Claude list pages, post now and schedule a content plan', async () => {
    const { page, key } = await setup();
    const pages = (await call(key, 'list_pages')).data;
    expect(pages[0].name).toBe('Bloom Bakery');
    expect(pages[0].accounts.map((a) => a.platform).sort()).toEqual(['linkedin', 'x']);

    const now = await call(key, 'create_post', { pageId: page.id, platforms: ['x', 'linkedin'], text: 'Fresh croissants are out!', when: 'now' });
    expect(now.isError).toBeFalsy();
    expect(now.data.status).toBe('published');

    const day = (n) => new Date(Date.now() + n * 86400_000).toISOString();
    const plan = await call(key, 'schedule_posts', {
      posts: [
        { pageId: page.id, platforms: ['x'], text: 'Monday muffins', when: 'schedule', scheduledAt: day(1) },
        { pageId: page.id, platforms: ['linkedin'], text: 'How we bake', when: 'schedule', scheduledAt: day(2) },
        { pageId: page.id, platforms: ['x'], text: 'x'.repeat(300), when: 'schedule', scheduledAt: day(3) },
      ],
    });
    expect(plan.data.created).toBe(2);
    expect(plan.data.failed).toBe(1);
    expect(plan.data.results[2].error).toMatch(/280/);

    const scheduled = (await call(key, 'list_posts', { status: 'scheduled' })).data;
    expect(scheduled).toHaveLength(2);

    const pub = await call(key, 'publish_post', { postId: scheduled[0].id });
    expect(pub.data.status).toBe('published');
    const del = await call(key, 'delete_post', { postId: scheduled[1].id });
    expect(del.data.deleted).toBe(scheduled[1].id);
  });

  it("returns readable errors and never touches another user's data", async () => {
    const { page } = await setup();
    const other = await setup();
    const res = await call(other.key, 'create_post', { pageId: page.id, platforms: ['x'], text: 'hi', when: 'now' });
    expect(res.isError).toBe(true);
    expect(res.data).toMatch(/Page not found/);
    expect((await call(other.key, 'get_post', { postId: 'nonsense' })).isError).toBe(true);
    const missing = await call(other.key, 'create_post', { pageId: other.page.id, platforms: ['instagram'], text: 'hi', when: 'now' });
    expect(missing.data).toMatch(/no account is linked/);
  });
});
