import { config } from './config.js';
import { connectDb, disconnectDb } from './lib/db.js';
import { logger } from './lib/logger.js';
import { createApp } from './app.js';
import { startScheduler } from './services/scheduler.js';
import { platformStatus } from './providers/index.js';

await connectDb();
logger.info('connected to MongoDB');

const server = createApp().listen(config.port, () => {
  logger.info({ port: config.port, publicUrl: config.publicUrl, platforms: platformStatus() }, 'Socallpost API listening');
});
const stopScheduler = config.runScheduler ? startScheduler(config.schedulerIntervalMs) : () => {};

async function shutdown(signal) {
  logger.info({ signal }, 'shutting down');
  stopScheduler();
  server.close();
  await disconnectDb();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
