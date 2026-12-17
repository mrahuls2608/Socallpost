import mongoose from 'mongoose';
import { PLATFORMS } from '../lib/platforms.js';
import { encrypt, decrypt } from '../lib/crypto.js';

// One linked platform account per page and platform. Tokens are encrypted at rest and never sent to clients.
const socialAccountSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    page: { type: mongoose.Schema.Types.ObjectId, ref: 'Page', required: true },
    platform: { type: String, enum: PLATFORMS, required: true },
    externalId: { type: String, required: true },
    username: String,
    displayName: String,
    avatarUrl: String,
    profileUrl: String,
    stats: {
      followers: Number,
      following: Number,
      posts: Number,
      views: Number,
    },
    scopes: [String],
    demo: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'expired', 'error'], default: 'active' },
    lastError: String,
    accessTokenEnc: { type: String, select: false },
    refreshTokenEnc: { type: String, select: false },
    tokenExpiresAt: Date,
    lastSyncedAt: Date,
  },
  { timestamps: true },
);
socialAccountSchema.index({ page: 1, platform: 1 }, { unique: true });

socialAccountSchema.methods.setTokens = function ({ accessToken, refreshToken, expiresIn }) {
  if (accessToken) this.accessTokenEnc = encrypt(accessToken);
  if (refreshToken) this.refreshTokenEnc = encrypt(refreshToken);
  this.tokenExpiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000) : undefined;
};

socialAccountSchema.methods.getTokens = function () {
  return { accessToken: decrypt(this.accessTokenEnc), refreshToken: decrypt(this.refreshTokenEnc) };
};

socialAccountSchema.methods.toPublic = function () {
  return {
    id: this.id,
    pageId: String(this.page),
    platform: this.platform,
    externalId: this.externalId,
    username: this.username,
    displayName: this.displayName,
    avatarUrl: this.avatarUrl,
    profileUrl: this.profileUrl,
    stats: this.stats || {},
    demo: this.demo,
    status: this.status,
    lastError: this.lastError,
    tokenExpiresAt: this.tokenExpiresAt,
    lastSyncedAt: this.lastSyncedAt,
    connectedAt: this.createdAt,
  };
};

export const SocialAccount = mongoose.model('SocialAccount', socialAccountSchema);
