import { Router } from 'express';
import { authenticate, requireVerified } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  onboardingSaveSchema,
  onboardingStepSchema,
  onboardingSkipSchema,
  onboardingLogoSchema,
  onboardingResumeSchema
} from '../validators/onboarding.validators.js';
import {
  lookups,
  state,
  save,
  stepComplete,
  stepSkip,
  logo,
  aiContent,
  resume,
  publish
} from '../controllers/onboarding.controller.js';

const router = Router();

router.get('/lookups', lookups);
router.get('/me', authenticate, state);
router.put('/me', authenticate, requireVerified, validate(onboardingSaveSchema), save);
router.post('/step', authenticate, requireVerified, validate(onboardingStepSchema), stepComplete);
router.post('/skip', authenticate, requireVerified, validate(onboardingSkipSchema), stepSkip);
router.post('/logo', authenticate, requireVerified, validate(onboardingLogoSchema), logo);
router.post('/content/ai', authenticate, requireVerified, aiContent);
router.post('/resume-later', authenticate, requireVerified, validate(onboardingResumeSchema), resume);
router.post('/publish', authenticate, requireVerified, publish);

export default router;
