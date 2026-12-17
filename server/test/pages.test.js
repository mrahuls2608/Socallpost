import { describe, it, expect } from 'vitest';
import { signup } from './helpers.js';

describe('pages', () => {
  it('creates, lists, updates and deletes pages', async () => {
    const u = await signup();
    const created = await u.api.post('/api/pages', { name: 'Bloom Bakery', description: 'Cakes', category: 'Food', color: '#FF7675' });
    expect(created.status).toBe(201);
    const id = created.body.page.id;
    expect(created.body.page.accounts).toEqual([]);

    const list = await u.api.get('/api/pages');
    expect(list.body.pages.map((p) => p.id)).toContain(id);

    const upd = await u.api.patch(`/api/pages/${id}`, { name: 'Bloom Bakery Co' });
    expect(upd.body.page.name).toBe('Bloom Bakery Co');

    const one = await u.api.get(`/api/pages/${id}`);
    expect(one.body.page.postCounts).toEqual({});

    expect((await u.api.delete(`/api/pages/${id}`)).status).toBe(204);
    expect((await u.api.get(`/api/pages/${id}`)).status).toBe(404);
  });

  it('validates input', async () => {
    const u = await signup();
    expect((await u.api.post('/api/pages', { name: '' })).status).toBe(400);
    expect((await u.api.post('/api/pages', { name: 'x', color: 'red' })).status).toBe(400);
    expect((await u.api.get('/api/pages/not-an-id')).status).toBe(404);
  });

  it("never exposes or changes another user's pages", async () => {
    const a = await signup('A');
    const b = await signup('B');
    const page = (await a.api.post('/api/pages', { name: 'Private' })).body.page;
    expect((await b.api.get(`/api/pages/${page.id}`)).status).toBe(404);
    expect((await b.api.patch(`/api/pages/${page.id}`, { name: 'hacked' })).status).toBe(404);
    expect((await b.api.delete(`/api/pages/${page.id}`)).status).toBe(404);
    expect((await b.api.get('/api/pages')).body.pages).toEqual([]);
    expect((await a.api.get(`/api/pages/${page.id}`)).body.page.name).toBe('Private');
  });
});
