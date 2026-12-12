import mongoose from 'mongoose';
import { Lead } from '../models/Lead.js';
import { findProfileBySlug } from './profile.service.js';
import { User } from '../models/User.js';
import { Activity } from '../models/Activity.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/apiError.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { sendMail } from './email.service.js';

async function findVisibleProfile(slug) {
  const profile = await findProfileBySlug(slug, '_id userId visibility companyName title profileType');
  if (!profile || profile.visibility === 'private') {
    throw new ApiError(404, 'Profile page not found', 'PROFILE_NOT_FOUND');
  }
  return profile;
}

export async function createLead(slug, { website, ...input }) {
  const profile = await findVisibleProfile(slug);
  // Honeypot filled in: a bot. Answer as if it worked so it doesn't adapt.
  if (website) return { ok: true };

  const lead = await Lead.create({ ...input, userId: profile.userId, profileId: profile._id });

  const who = input.subject ? `${lead.name} about ${input.subject}` : lead.name;
  await Promise.allSettled([
    Notification.create({ userId: profile.userId, title: 'New enquiry', message: `New enquiry from ${who}`, type: 'success' }),
    Activity.create({ userId: profile.userId, type: 'lead_captured', description: `Enquiry from ${who}`, metadata: { leadId: lead._id } }),
  ]);
  notifyOwner(profile, lead).catch((err) => logger.warn({ err }, 'Lead email to owner failed'));

  return { ok: true };
}

async function notifyOwner(profile, lead) {
  const owner = await User.findById(profile.userId).select('email');
  if (!owner?.email) return;
  const lines = [
    `Name: ${lead.name}`,
    lead.email && `Email: ${lead.email}`,
    lead.phone && `Phone: ${lead.phone}`,
    lead.subject && `About: ${lead.subject}`,
    lead.message && `\n${lead.message}`,
  ].filter(Boolean);
  await sendMail({
    to: owner.email,
    subject: `New enquiry from ${lead.name}`,
    text: `${lines.join('\n')}\n\nSee all enquiries: ${env.CLIENT_URL}/leads`,
  });
}

export async function listLeads(userId, { status, page = 1, limit = 20 }) {
  const filter = { userId };
  if (status) filter.status = status;
  const [items, total, counts] = await Promise.all([
    Lead.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Lead.countDocuments(filter),
    Lead.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(String(userId)) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);
  return {
    items,
    meta: { page, limit, total, counts: Object.fromEntries(counts.map((c) => [c._id, c.count])) },
  };
}

export async function updateLead(userId, id, changes) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid enquiry id', 'LEAD_INVALID_ID');
  const lead = await Lead.findOneAndUpdate({ _id: id, userId }, changes, { new: true, runValidators: true });
  if (!lead) throw new ApiError(404, 'Enquiry not found', 'LEAD_NOT_FOUND');
  return lead;
}

const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function exportLeadsCsv(userId) {
  // shortcut: loads all leads into memory; stream with a cursor if accounts reach tens of thousands.
  const leads = await Lead.find({ userId }).sort({ createdAt: -1 }).lean();
  const header = ['Date', 'Name', 'Email', 'Phone', 'About', 'Message', 'Status', 'Notes'];
  const rows = leads.map((l) =>
    [l.createdAt.toISOString(), l.name, l.email, l.phone, l.subject, l.message, l.status, l.notes].map(csvCell).join(','),
  );
  return [header.map(csvCell).join(','), ...rows].join('\r\n');
}

// Visitor interactions on a public page, for the owner's analytics.
export async function recordProfileEvent(slug, { type, label }) {
  const profile = await findVisibleProfile(slug);
  await Activity.create({
    userId: profile.userId,
    type,
    description: label ? `${type.replace('_', ' ')}: ${label}` : type.replace('_', ' '),
    metadata: { linkTitle: label },
  });
  return { ok: true };
}
