import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Page } from '../models/Page.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { Post } from '../models/Post.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { validate } from '../middleware/validate.js';
import { requireSession as requireAuth } from '../middleware/auth.js';
import { ApiKey } from '../models/ApiKey.js';
import { issueSession, rotateRefreshToken, revokeRefreshToken, signAccessToken } from '../services/tokens.js';
import { conflict, unauthorized, notFound } from '../lib/errors.js';
import { config } from '../config.js';

const router = Router();

const email = z.string().trim().toLowerCase().email().max(254);
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .refine((p) => /[a-zA-Z]/.test(p) && /\d/.test(p), 'Password needs at least one letter and one number');

const registerSchema = z.object({ name: z.string().trim().min(1).max(80), email, password });
const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
const refreshSchema = z.object({ refreshToken: z.string().min(10).max(200) });

// Same cost for unknown emails, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser-password', 10);

router.post('/register', validate(registerSchema), async (req, res) => {
  const { name, email: mail, password: pw } = req.body;
  if (await User.exists({ email: mail })) throw conflict('An account with this email already exists');
  const user = await User.create({ name, email: mail, passwordHash: await bcrypt.hash(pw, 12) });
  res.status(201).json({ user: user.toPublic(), ...(await issueSession(user)) });
});

router.post('/login', validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  const ok = await bcrypt.compare(req.body.password, user?.passwordHash || DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Incorrect email or password');
  res.json({ user: user.toPublic(), ...(await issueSession(user)) });
});

router.post('/refresh', validate(refreshSchema), async (req, res) => {
  const { userId, refreshToken } = await rotateRefreshToken(req.body.refreshToken);
  const user = await User.findById(userId);
  if (!user) throw unauthorized();
  res.json({ user: user.toPublic(), accessToken: signAccessToken(user), refreshToken, expiresIn: config.accessTokenTtlSec });
});

router.post('/logout', async (req, res) => {
  if (typeof req.body?.refreshToken === 'string') await revokeRefreshToken(req.body.refreshToken);
  res.status(204).end();
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw notFound();
  res.json({ user: user.toPublic() });
});

router.patch('/me', requireAuth, validate(z.object({ name: z.string().trim().min(1).max(80) })), async (req, res) => {
  const user = await User.findByIdAndUpdate(req.userId, { name: req.body.name }, { returnDocument: 'after' });
  if (!user) throw notFound();
  res.json({ user: user.toPublic() });
});

// Deletes the user and everything they own (pages, linked accounts and their tokens, posts, sessions).
router.delete('/me', requireAuth, validate(z.object({ password: z.string().min(1).max(128) })), async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw notFound();
  if (!(await bcrypt.compare(req.body.password, user.passwordHash))) throw unauthorized('Incorrect password');
  await Promise.all([
    Post.deleteMany({ owner: user._id }),
    SocialAccount.deleteMany({ owner: user._id }),
    Page.deleteMany({ owner: user._id }),
    RefreshToken.deleteMany({ user: user._id }),
    ApiKey.deleteMany({ owner: user._id }),
  ]);
  await user.deleteOne();
  res.status(204).end();
});

export default router;
