import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export async function sendSms({ to, message }) {
  // The message holds an OTP: show it only in local development.
  logger.info({ to, ...(env.NODE_ENV === 'development' && { preview: message }) }, 'SMS provider not configured, SMS skipped');
  return { skipped: true };
}
