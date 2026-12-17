import { verifyAccessToken } from '../services/tokens.js';
import { ApiKey } from '../models/ApiKey.js';
import { unauthorized } from '../lib/errors.js';
import { sha256 } from '../lib/crypto.js';

export const API_KEY_PREFIX = 'sp_';

async function userFromApiKey(key) {
  const doc = await ApiKey.findOneAndUpdate({ keyHash: sha256(key) }, { lastUsedAt: new Date() }, { returnDocument: 'after' });
  return doc ? String(doc.owner) : null;
}

// Accepts either an app session token (JWT) or, when allowApiKey is set, a personal API key.
export const authenticate = ({ allowApiKey = false } = {}) =>
  async function requireAuth(req, _res, next) {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) return next(unauthorized());
    if (token.startsWith(API_KEY_PREFIX)) {
      if (!allowApiKey) return next(unauthorized('API keys cannot be used here'));
      const userId = await userFromApiKey(token);
      if (!userId) return next(unauthorized('Invalid API key'));
      req.userId = userId;
      req.viaApiKey = true;
      return next();
    }
    try {
      req.userId = verifyAccessToken(token).sub;
      next();
    } catch {
      next(unauthorized('Session expired'));
    }
  };

export const requireAuth = authenticate({ allowApiKey: true });
export const requireSession = authenticate({ allowApiKey: false });
