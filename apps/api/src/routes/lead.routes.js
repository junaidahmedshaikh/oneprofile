import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { leadUpdateSchema } from '../validators/lead.validators.js';
import { listLeads, updateLead, exportLeads } from '../controllers/lead.controller.js';

// The owner's enquiry inbox. Public submission lives under /profiles/public/:slug/leads.
const router = Router();

router.get('/', authenticate, listLeads);
router.get('/export', authenticate, exportLeads);
router.patch('/:id', authenticate, validate(leadUpdateSchema), updateLead);

export default router;
