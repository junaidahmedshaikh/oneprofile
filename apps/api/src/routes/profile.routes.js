import { Router } from 'express';
import { authenticate, requireVerified } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { profileUpdateSchema, imageUploadSchema } from '../validators/profile.validators.js';
import rateLimit from 'express-rate-limit';
import { leadCreateSchema, profileEventSchema } from '../validators/lead.validators.js';
import { createLead, recordEvent } from '../controllers/lead.controller.js';
import {
  getMe,
  updateMe,
  getPublic,
  uploadAvatar,
  uploadCover,
  downloadVCard,
  uploadImage
} from '../controllers/profile.controller.js';

const router = Router();

// Public write endpoints: anyone can call them, so cap per IP.
const publicLimit = (limit) =>
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please try again later.', code: 'RATE_LIMITED' },
  });
const leadLimiter = publicLimit(10);
const eventLimiter = publicLimit(300);

// Secure editing routes
router.get('/me', authenticate, getMe);
router.put('/me', authenticate, requireVerified, validate(profileUpdateSchema), updateMe);
router.post('/me/upload-avatar', authenticate, requireVerified, validate(imageUploadSchema), uploadAvatar);
router.post('/me/upload-cover', authenticate, requireVerified, validate(imageUploadSchema), uploadCover);
router.post('/me/upload-image', authenticate, requireVerified, validate(imageUploadSchema), uploadImage);

// Public profile viewer routes
router.get('/public/:slug', getPublic);
router.get('/public/:slug/vcard', downloadVCard);
router.post('/public/:slug/leads', leadLimiter, validate(leadCreateSchema), createLead);
router.post('/public/:slug/events', eventLimiter, validate(profileEventSchema), recordEvent);

export default router;
