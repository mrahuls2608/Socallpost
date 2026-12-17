import { Router } from 'express';
import { z } from 'zod';
import { Page } from '../models/Page.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { Post } from '../models/Post.js';
import { validate } from '../middleware/validate.js';
import { findOwnedPage } from '../services/posts.js';

const router = Router();

const pageFields = {
  name: z.string().trim().min(1, 'Name is required').max(80),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().max(40).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value like #6C5CE7').optional(),
};
const createSchema = z.object(pageFields);
const updateSchema = z.object(pageFields).partial().refine((v) => Object.keys(v).length > 0, 'Nothing to update');


export async function withAccounts(pages) {
  const accounts = await SocialAccount.find({ page: { $in: pages.map((p) => p._id) } });
  return pages.map((p) => p.toPublic(accounts.filter((a) => String(a.page) === p.id).map((a) => a.toPublic())));
}

router.get('/', async (req, res) => {
  const pages = await Page.find({ owner: req.userId }).sort({ createdAt: -1 });
  res.json({ pages: await withAccounts(pages) });
});

router.post('/', validate(createSchema), async (req, res) => {
  const count = await Page.countDocuments({ owner: req.userId });
  if (count >= 100) return res.status(400).json({ error: 'You can have at most 100 pages' });
  const page = await Page.create({ ...req.body, owner: req.userId });
  res.status(201).json({ page: page.toPublic([]) });
});

router.get('/:id', async (req, res) => {
  const page = await findOwnedPage(req.params.id, req.userId);
  const [full] = await withAccounts([page]);
  const postCounts = await Post.aggregate([{ $match: { page: page._id } }, { $group: { _id: '$status', n: { $sum: 1 } } }]);
  res.json({ page: { ...full, postCounts: Object.fromEntries(postCounts.map((c) => [c._id, c.n])) } });
});

router.patch('/:id', validate(updateSchema), async (req, res) => {
  const page = await findOwnedPage(req.params.id, req.userId);
  Object.assign(page, req.body);
  await page.save();
  const [full] = await withAccounts([page]);
  res.json({ page: full });
});

router.delete('/:id', async (req, res) => {
  const page = await findOwnedPage(req.params.id, req.userId);
  await Promise.all([Post.deleteMany({ page: page._id }), SocialAccount.deleteMany({ page: page._id })]);
  await page.deleteOne();
  res.status(204).end();
});

export default router;
