import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { validate } from '../middleware/validate.js';
import { notFound } from '../lib/errors.js';
import { postBody, createPost, findOwnedPost, updatePost, publishExisting, deletePost, listPosts } from '../services/posts.js';

const router = Router();

const listQuery = z.object({
  pageId: z.string().optional(),
  status: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

router.get('/', validate(listQuery, 'query'), async (req, res) => {
  const { pageId } = req.validQuery;
  if (pageId && !mongoose.isValidObjectId(pageId)) throw notFound('Page not found');
  const posts = await listPosts(req.userId, req.validQuery);
  res.json({ posts: posts.map((p) => p.toPublic()) });
});

router.post('/', validate(postBody), async (req, res) => {
  res.status(201).json({ post: (await createPost(req.userId, req.body)).toPublic() });
});

router.get('/:id', async (req, res) => {
  res.json({ post: (await findOwnedPost(req.params.id, req.userId)).toPublic() });
});

router.patch('/:id', validate(postBody.omit({ pageId: true })), async (req, res) => {
  res.json({ post: (await updatePost(req.params.id, req.userId, req.body)).toPublic() });
});

router.post('/:id/publish', async (req, res) => {
  res.json({ post: (await publishExisting(req.params.id, req.userId)).toPublic() });
});

router.delete('/:id', async (req, res) => {
  await deletePost(req.params.id, req.userId);
  res.status(204).end();
});

export default router;
