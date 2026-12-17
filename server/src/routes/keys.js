import { Router } from 'express';
import { z } from 'zod';
import { ApiKey } from '../models/ApiKey.js';
import { validate } from '../middleware/validate.js';
import { requireSession, API_KEY_PREFIX } from '../middleware/auth.js';
import { randomToken, sha256 } from '../lib/crypto.js';
import { badRequest, notFound } from '../lib/errors.js';

const router = Router();
// Keys can only be managed from a signed-in app session, never with another API key.
router.use(requireSession);

router.get('/', async (req, res) => {
  const keys = await ApiKey.find({ owner: req.userId }).sort({ createdAt: -1 });
  res.json({ keys: keys.map((k) => k.toPublic()) });
});

router.post('/', validate(z.object({ name: z.string().trim().min(1).max(60) })), async (req, res) => {
  if ((await ApiKey.countDocuments({ owner: req.userId })) >= 20) throw badRequest('You can have at most 20 API keys');
  const key = `${API_KEY_PREFIX}${randomToken(32)}`;
  const doc = await ApiKey.create({ owner: req.userId, name: req.body.name, prefix: key.slice(0, 10), keyHash: sha256(key) });
  // The full key is shown once, here, and never again.
  res.status(201).json({ key, apiKey: doc.toPublic() });
});

router.delete('/:id', async (req, res) => {
  const r = await ApiKey.deleteOne({ _id: req.params.id, owner: req.userId });
  if (!r.deletedCount) throw notFound('API key not found');
  res.status(204).end();
});

export default router;
