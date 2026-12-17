// Demo provider: stands in for a platform whose developer keys are not configured, so the
// whole app (linking, composing, scheduling, publishing) can be tried end to end.
// Nothing is sent to the real platform. Demo accounts are clearly flagged in the API and UI.
import crypto from 'node:crypto';
import { PLATFORM_RULES } from '../lib/platforms.js';

const seed = (s) => parseInt(crypto.createHash('md5').update(s).digest('hex').slice(0, 8), 16);

export function demoProvider(platform) {
  return {
    platform,
    demo: true,
    usesPkce: false,
    scopes: ['demo'],
    isConfigured: () => true,

    // The "consent screen" is served by this API (see routes/oauth.js).
    authorizeUrl({ state, publicUrl }) {
      return `${publicUrl}/oauth/demo/${platform}?state=${encodeURIComponent(state)}`;
    },

    async exchangeCode({ code }) {
      return { accessToken: `demo-access-${code}`, refreshToken: `demo-refresh-${code}`, expiresIn: 3600, scopes: ['demo'] };
    },

    async refresh() {
      return { accessToken: `demo-access-${crypto.randomUUID()}`, expiresIn: 3600 };
    },

    async fetchProfile({ accessToken, handle }) {
      const name = (handle || 'socallpost.demo').replace(/[^a-zA-Z0-9._]/g, '').slice(0, 30) || 'socallpost.demo';
      const n = seed(`${platform}:${name}`);
      const label = PLATFORM_RULES[platform].label;
      return {
        externalId: `demo-${platform}-${name}`,
        username: name,
        displayName: `${name} (${label} demo)`,
        avatarUrl: undefined,
        profileUrl: undefined,
        stats: { followers: 100 + (n % 50_000), following: 10 + (n % 900), posts: 5 + (n % 400), ...(platform === 'youtube' ? { views: 1000 + (n % 2_000_000) } : {}) },
        _token: accessToken,
      };
    },

    async publish() {
      await new Promise((r) => setTimeout(r, 150));
      return { externalId: `demo-post-${crypto.randomUUID()}`, url: undefined };
    },
  };
}
