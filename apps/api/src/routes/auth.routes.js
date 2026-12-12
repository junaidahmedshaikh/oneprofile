import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  register,
  login,
  otpLoginRequest,
  otpLoginVerify,
  refresh,
  logout,
  logoutAll,
  profile,
  resetPassword,
  googleStart,
  googleCallback,
  verifyRegistration,
  resendRegistration,
  requestForgotPassword,
  verifyForgotPassword,
  requestChangeEmail,
  confirmChangeEmailVerify
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  resetPasswordSchema,
  refreshSchema,
  verifyRegistrationSchema,
  resendRegistrationSchema,
  forgotPasswordRequestSchema,
  forgotPasswordVerifySchema,
  changeEmailRequestSchema,
  changeEmailConfirmSchema,
  changePasswordSchema,
  deleteAccountSchema
} from '../validators/auth.validators.js';
import { changePassword, listSessions as listAccountSessions, revokeSession, deleteAccount } from '../controllers/account.controller.js';

const router = Router();

// Per-IP limits on top of the global one: guessing passwords/OTPs, and endpoints that send email or SMS.
const limit = (max, code) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many attempts. Please wait a few minutes and try again.', code },
  });
const guessLimiter = limit(20, 'AUTH_RATE_LIMITED');
const sendLimiter = limit(5, 'AUTH_SEND_RATE_LIMITED');

router.post('/register', sendLimiter, validate(registerSchema), register);
router.post('/login', guessLimiter, validate(loginSchema), login);
router.post('/otp/request', sendLimiter, validate(otpRequestSchema), otpLoginRequest);
router.post('/otp/verify', guessLimiter, validate(otpVerifySchema), otpLoginVerify);
router.post('/refresh', validate(refreshSchema), refresh);
router.post('/logout', logout);
router.post('/logout-all', authenticate, logoutAll);
router.get('/me', authenticate, profile);
router.post('/reset-password', guessLimiter, validate(resetPasswordSchema), resetPassword);
router.get('/google', googleStart);
router.get('/google/callback', googleCallback);

// New Email OTP verification endpoints
router.post('/verify-registration/confirm', guessLimiter, validate(verifyRegistrationSchema), verifyRegistration);
router.post('/verify-registration/resend', sendLimiter, validate(resendRegistrationSchema), resendRegistration);
router.post('/forgot-password/request', sendLimiter, validate(forgotPasswordRequestSchema), requestForgotPassword);
router.post('/forgot-password/verify', guessLimiter, validate(forgotPasswordVerifySchema), verifyForgotPassword);
router.post('/change-email/request', sendLimiter, authenticate, validate(changeEmailRequestSchema), requestChangeEmail);
router.post('/change-email/confirm', authenticate, validate(changeEmailConfirmSchema), confirmChangeEmailVerify);


// Account settings
router.post('/change-password', guessLimiter, authenticate, validate(changePasswordSchema), changePassword);
router.get('/sessions', authenticate, listAccountSessions);
router.delete('/sessions/:id', authenticate, revokeSession);
router.delete('/account', guessLimiter, authenticate, validate(deleteAccountSchema), deleteAccount);

export default router;
