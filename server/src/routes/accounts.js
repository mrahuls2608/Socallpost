import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { PLATFORMS, PLATFORM_RULES } from '../lib/platforms.js';
import { OAuthState } from '../models/OAuthState.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { Post } from '../models/Post.js';
import { providerForConnect, platformStatus } from '../providers/index.js';
import { syncAccount } from '../services/accounts.js';
import { validate } from '../middleware/validate.js';
import { badRequest, notFound } from '../lib/errors.js';
import { pkcePair, randomToken } from '../lib/crypto.js';
import { findOwnedPage } from '../services/posts.js';

const router = Router();

export const isAllowedAppRedirect = (url) => config.appRedirectPrefixes.some((p) => url.startsWith(p));

router.get('/platforms', (_req, res) => {
  res.json({ platforms: platformStatus().map((s) => ({ ...s, ...PLATFORM_RULES[s.platform] })) });
});

const connectSchema = z.object({ appRedirect: z.string().max(500).refine(isAllowedAppRedirect, 'appRedirect is not an allowed app URL') });

// Step 1 of linking: returns the platform's consent URL for the app to open in a browser.
router.post('/pages/:pageId/connect/:platform', validate(connectSchema), async (req, res) => {
  const { platform } = req.params;
  if (!PLATFORMS.includes(platform)) throw notFound('Unknown platform');
  const page = await findOwnedPage(req.params.pageId, req.userId);
  const provider = providerForConnect(platform);
  if (!provider) throw badRequest(`${PLATFORM_RULES[platform].label} is not configured on this server`);

  const state = randomToken(24);
  const pkce = provider.usesPkce ? pkcePair() : null;
  await OAuthState.create({
    state,
    owner: req.userId,
    page: page._id,
    platform,
    codeVerifier: pkce?.verifier,
    appRedirect: req.body.appRedirect,
    demo: Boolean(provider.demo),
    expiresAt: new Date(Date.now() + 10 * 60_000),
  });
  const authUrl = provider.authorizeUrl({
    state,
    redirectUri: `${config.publicUrl}/oauth/callback/${platform}`,
    codeChallenge: pkce?.challenge,
    publicUrl: config.publicUrl,
  });
  res.json({ authUrl, demo: Boolean(provider.demo) });
});

async function findOwnedAccount(id, owner) {
  const account = await SocialAccount.findOne({ _id: id, owner });
  if (!account) throw notFound('Linked account not found');
  return account;
}

router.get('/accounts/:id', async (req, res) => {
  res.json({ account: (await findOwnedAccount(req.params.id, req.userId)).toPublic() });
});

router.post('/accounts/:id/sync', async (req, res) => {
  const account = await findOwnedAccount(req.params.id, req.userId);
  res.json({ account: (await syncAccount(account._id)).toPublic() });
});

// Unlinks an account and deletes its stored tokens. Unpublished posts lose that target.
router.delete('/accounts/:id', async (req, res) => {
  const account = await findOwnedAccount(req.params.id, req.userId);
  await Post.updateMany({ owner: req.userId, status: { $in: ['draft', 'scheduled'] } }, { $pull: { targets: { account: account._id } } });
  await Post.deleteMany({ owner: req.userId, status: { $in: ['draft', 'scheduled'] }, targets: { $size: 0 } });
  await account.deleteOne();
  res.status(204).end();
});

export default router;
