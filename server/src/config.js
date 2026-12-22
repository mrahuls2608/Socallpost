import 'dotenv/config';

const env = process.env;
const isProd = env.NODE_ENV === 'production';
const isTest = env.NODE_ENV === 'test';
const devSecret = 'dev-only-insecure-secret-change-me-0123456789abcdef';

function required(name, fallback) {
  // An empty value (as left by copying .env.example) counts as unset.
  const v = env[name] || fallback;
  if (v === undefined || v === '') throw new Error(`Missing required env var ${name}`);
  return v;
}

const list = (v, d = '') => (v ?? d).split(',').map((s) => s.trim()).filter(Boolean);

export const config = {
  isProd,
  isTest,
  port: Number(env.PORT || 4000),
  mongoUrl: required('MONGODB_URI', isProd ? undefined : isTest ? 'mongodb://127.0.0.1:27017/socallpost_test' : 'mongodb://127.0.0.1:27017/socallpost'),
  jwtSecret: required('JWT_SECRET', isProd ? undefined : devSecret),
  // Used to encrypt social access/refresh tokens at rest (AES-256-GCM).
  encryptionKey: required('ENCRYPTION_KEY', isProd ? undefined : devSecret),
  // Public base URL of this API; OAuth providers redirect to `${publicUrl}/oauth/callback/:platform`.
  publicUrl: (env.PUBLIC_API_URL || `http://localhost:${env.PORT || 4000}`).replace(/\/$/, ''),
  // Deep-link prefixes the API may send the user back to after OAuth (prevents open redirects).
  appRedirectPrefixes: list(env.APP_REDIRECT_PREFIXES, isProd ? 'socallpost://' : 'socallpost://,exp://,exps://,http://localhost'),
  corsOrigins: list(env.CORS_ORIGINS, isProd ? '' : 'http://localhost:8081,http://localhost:19006'),
  accessTokenTtlSec: Number(env.ACCESS_TOKEN_TTL_SEC || 15 * 60),
  refreshTokenTtlDays: Number(env.REFRESH_TOKEN_TTL_DAYS || 30),
  // Demo mode lets a platform be linked and "published" to without real developer keys.
  // It is used only for platforms whose keys are not set, and is off in production unless enabled.
  demoMode: env.SOCIAL_DEMO_MODE ? env.SOCIAL_DEMO_MODE === 'true' : !isProd,
  schedulerIntervalMs: Number(env.SCHEDULER_INTERVAL_MS || 30_000),
  runScheduler: env.RUN_SCHEDULER ? env.RUN_SCHEDULER === 'true' : !isTest,
  authRateLimitPerMin: Number(env.RATE_LIMIT_AUTH_PER_MIN || (isTest ? 10_000 : 20)),
  apiRateLimitPerMin: Number(env.RATE_LIMIT_API_PER_MIN || (isTest ? 100_000 : 600)),
  logLevel: env.LOG_LEVEL || (isTest ? 'silent' : 'info'),
  providers: {
    instagram: { clientId: env.INSTAGRAM_CLIENT_ID, clientSecret: env.INSTAGRAM_CLIENT_SECRET, graphVersion: env.INSTAGRAM_GRAPH_VERSION || 'v23.0' },
    youtube: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
    linkedin: { clientId: env.LINKEDIN_CLIENT_ID, clientSecret: env.LINKEDIN_CLIENT_SECRET, apiVersion: env.LINKEDIN_API_VERSION || '202511' },
    x: { clientId: env.X_CLIENT_ID, clientSecret: env.X_CLIENT_SECRET },
  },
};

if (isProd && config.jwtSecret === devSecret) throw new Error('Set a real JWT_SECRET in production');
if (isProd && config.encryptionKey === devSecret) throw new Error('Set a real ENCRYPTION_KEY in production');
