import pino from 'pino';
import { config } from '../config.js';

export const logger = pino({
  level: config.logLevel,
  redact: ['req.headers.authorization', 'req.headers.cookie', '*.accessToken', '*.refreshToken', '*.password'],
  ...(config.isProd || config.isTest ? {} : { transport: { target: 'pino-pretty', options: { colorize: true } } }),
});
