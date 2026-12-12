import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: { production: 'info', test: 'silent' }[env.NODE_ENV] || 'debug',
  base: undefined,
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      '*.password',
      '*.refreshToken',
      '*.accessToken',
      '*.otp',
      '*.token'
    ],
    remove: true
  }
});
