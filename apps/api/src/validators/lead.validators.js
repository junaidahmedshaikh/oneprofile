import { z } from 'zod';
import { LEAD_STATUSES } from '../models/Lead.js';

export const leadCreateSchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your name').max(100),
    email: z.union([z.literal(''), z.string().trim().email('Enter a valid email').max(254)]).optional().default(''),
    phone: z.string().trim().max(30).optional().default(''),
    message: z.string().trim().max(2000).optional().default(''),
    subject: z.string().trim().max(160).optional().default(''),
    website: z.string().max(200).optional().default(''), // honeypot: real visitors never see this field
  })
  .refine((v) => v.email || v.phone.replace(/\D/g, '').length >= 7, {
    message: 'Add an email or phone number so they can reply',
    path: ['email'],
  });

export const leadUpdateSchema = z
  .object({
    status: z.enum(LEAD_STATUSES).optional(),
    notes: z.string().trim().max(5000).optional(),
  })
  .refine((v) => v.status !== undefined || v.notes !== undefined, 'Nothing to update');

const EVENT_TYPES = ['link_clicked', 'vcard_downloaded', 'contact_clicked', 'qr_scanned'];

export const profileEventSchema = z.object({
  type: z.enum(EVENT_TYPES),
  label: z.string().trim().max(120).optional().default(''),
});
