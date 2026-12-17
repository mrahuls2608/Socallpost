import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { randomToken, sha256 } from '../lib/crypto.js';
import { unauthorized } from '../lib/errors.js';

export function signAccessToken(user) {
  return jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.accessTokenTtlSec, algorithm: 'HS256' });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
}

async function issueRefreshToken(userId, family = randomToken(16)) {
  const token = randomToken(48);
  await RefreshToken.create({
    user: userId,
    tokenHash: sha256(token),
    family,
    expiresAt: new Date(Date.now() + config.refreshTokenTtlDays * 86400_000),
  });
  return token;
}

export async function issueSession(user) {
  return { accessToken: signAccessToken(user), refreshToken: await issueRefreshToken(user._id), expiresIn: config.accessTokenTtlSec };
}

// Rotates a refresh token. Reusing an already-rotated token revokes its whole family (theft detection).
export async function rotateRefreshToken(token) {
  const doc = await RefreshToken.findOne({ tokenHash: sha256(token || '') });
  if (!doc || doc.expiresAt < new Date()) throw unauthorized('Session expired, please sign in again');
  if (doc.revokedAt) {
    await RefreshToken.updateMany({ family: doc.family }, { revokedAt: new Date() });
    throw unauthorized('Session expired, please sign in again');
  }
  const claimed = await RefreshToken.findOneAndUpdate({ _id: doc._id, revokedAt: null }, { revokedAt: new Date() });
  if (!claimed) throw unauthorized('Session expired, please sign in again');
  return { userId: doc.user, refreshToken: await issueRefreshToken(doc.user, doc.family) };
}

export async function revokeRefreshToken(token) {
  await RefreshToken.updateOne({ tokenHash: sha256(token || '') }, { revokedAt: new Date() });
}
