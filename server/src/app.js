import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoose from 'mongoose';
import { pinoHttp } from 'pino-http';
import { rateLimit } from 'express-rate-limit';
import { config } from './config.js';
import { logger } from './lib/logger.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import pageRoutes from './routes/pages.js';
import accountRoutes from './routes/accounts.js';
import postRoutes from './routes/posts.js';
import dashboardRoutes from './routes/dashboard.js';
import oauthRoutes from './routes/oauth.js';
import keyRoutes from './routes/keys.js';
import mcpRoutes from './routes/mcp.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], styleSrc: ["'unsafe-inline'"], formAction: ["'self'"], frameAncestors: ["'none'"] } },
      // The sign-in popup passes through /oauth on its way back to the web app, which then reads the result
      // through window.opener. A same-origin opener policy would cut that link.
      crossOriginOpenerPolicy: false,
    }),
  );
  app.use(cors({ origin: config.corsOrigins.length ? config.corsOrigins : false }));
  app.use(pinoHttp({ logger, autoLogging: !config.isTest, customProps: () => ({}) }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'up' : 'down' }));
  app.get('/', (_req, res) => res.json({ name: 'Socallpost API', docs: 'https://github.com/mrahuls2608/Socallpost#api' }));

  const limiter = (perMin) => rateLimit({ windowMs: 60_000, limit: perMin, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many requests, slow down' } });

  app.use('/oauth', limiter(config.isTest ? 100_000 : 60), oauthRoutes);
  app.use('/api/auth', limiter(config.authRateLimitPerMin), authRoutes);
  app.use('/mcp', limiter(config.apiRateLimitPerMin), mcpRoutes);
  app.use('/api/keys', limiter(config.apiRateLimitPerMin), keyRoutes);
  app.use('/api', limiter(config.apiRateLimitPerMin), requireAuth);
  app.use('/api/pages', pageRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api', accountRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
