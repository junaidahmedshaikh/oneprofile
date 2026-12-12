import crypto from 'crypto';
import { generateSecureToken, sha256 } from './crypto.js';

export function generateOtp(length = 6) {
  return `${crypto.randomInt(0, 10 ** length)}`.padStart(length, '0');
}

export function createOtpChallenge(length = 6) {
  const otp = generateOtp(length);
  return {
    otp,
    hash: sha256(otp),
    token: generateSecureToken(24)
  };
}
