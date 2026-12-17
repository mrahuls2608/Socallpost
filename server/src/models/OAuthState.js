import mongoose from 'mongoose';
import { PLATFORMS } from '../lib/platforms.js';

// Short-lived, single-use record that ties an OAuth redirect back to the user, page and app that started it.
const oauthStateSchema = new mongoose.Schema({
  state: { type: String, required: true, unique: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  page: { type: mongoose.Schema.Types.ObjectId, ref: 'Page', required: true },
  platform: { type: String, enum: PLATFORMS, required: true },
  codeVerifier: String,
  appRedirect: { type: String, required: true },
  demo: { type: Boolean, default: false },
  demoHandle: String,
  used: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true },
});
oauthStateSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OAuthState = mongoose.model('OAuthState', oauthStateSchema);
