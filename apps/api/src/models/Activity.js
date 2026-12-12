import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'profile_view', 'card_shared', 'onboarding_step', 'onboarding_published', 'appointment_booked',
        'lead_captured', 'link_clicked', 'vcard_downloaded', 'contact_clicked', 'qr_scanned'
      ],
      required: true,
      index: true
    },
    description: { type: String, required: true, trim: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

// Compound index to fetch the most recent activities quickly
activitySchema.index({ userId: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema, process.env.ACTIVITY_COLLECTION || 'activities');
