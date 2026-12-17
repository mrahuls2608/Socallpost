import { config } from '../config.js';
import { PLATFORMS } from '../lib/platforms.js';
import { instagram } from './instagram.js';
import { youtube } from './youtube.js';
import { linkedin } from './linkedin.js';
import { x } from './x.js';
import { demoProvider } from './demo.js';

const real = { instagram, youtube, linkedin, x };
const demo = Object.fromEntries(PLATFORMS.map((p) => [p, demoProvider(p)]));

// Provider used for new connections: the real one when keys are set, else the demo one (if allowed).
export function providerForConnect(platform) {
  if (real[platform].isConfigured()) return real[platform];
  if (config.demoMode) return demo[platform];
  return null;
}

// Provider for an existing account (demo accounts keep using the demo provider).
export const providerForAccount = (account) => (account.demo ? demo[account.platform] : real[account.platform]);

export function platformStatus() {
  return PLATFORMS.map((p) => ({
    platform: p,
    mode: real[p].isConfigured() ? 'live' : config.demoMode ? 'demo' : 'unavailable',
  }));
}
