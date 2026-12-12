import mongoose from 'mongoose';

export const LEAD_STATUSES = ['new', 'contacted', 'won', 'lost'];

// An enquiry a visitor sent from a public profile.
const leadSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'Profile', required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    message: { type: String, trim: true, default: '' },
    subject: { type: String, trim: true, default: '' }, // e.g. the service or product asked about
    status: { type: String, enum: LEAD_STATUSES, default: 'new' },
    notes: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
);

leadSchema.index({ userId: 1, createdAt: -1 });
leadSchema.index({ userId: 1, status: 1, createdAt: -1 });

export const Lead = mongoose.model('Lead', leadSchema, process.env.LEAD_COLLECTION || 'leads');
