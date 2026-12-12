import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Session } from '../models/Session.js';
import { Profile } from '../models/Profile.js';
import { ProfileView } from '../models/ProfileView.js';
import { Activity } from '../models/Activity.js';
import { Notification } from '../models/Notification.js';
import { Appointment } from '../models/Appointment.js';
import { Lead } from '../models/Lead.js';
import { Device } from '../models/Device.js';
import { EmailOtp } from '../models/EmailOtp.js';
import { OtpChallenge } from '../models/OtpChallenge.js';
import { PasswordResetToken } from '../models/PasswordResetToken.js';
import { OAuthAccount } from '../models/OAuthAccount.js';
import { OnboardingDraft } from '../models/OnboardingDraft.js';
import { OnboardingResumeToken } from '../models/OnboardingResumeToken.js';
import { EnterpriseQuote } from '../models/EnterpriseQuote.js';
import { Membership } from '../models/Membership.js';
import { Tenant } from '../models/Tenant.js';
import { ApiError } from '../utils/apiError.js';
import { comparePassword, hashPassword } from '../utils/password.js';
import { revokeAllUserSessions } from './session.service.js';

export async function changePassword(userId, sessionId, { currentPassword, newPassword }) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'Account not found', 'AUTH_ACCOUNT_NOT_FOUND');
  // Accounts created with Google have no password yet; they set one here without a current one.
  if (user.passwordHash && !(await comparePassword(currentPassword || '', user.passwordHash))) {
    throw new ApiError(400, 'Current password is incorrect', 'AUTH_WRONG_PASSWORD');
  }
  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  await revokeAllUserSessions(user._id, sessionId); // sign out other devices, keep this one
  return { ok: true };
}

export async function listSessions(userId, currentSessionId) {
  const sessions = await Session.find({ userId, isRevoked: false, expiresAt: { $gt: new Date() } })
    .select('deviceName deviceType os browser userAgent ipAddress createdAt lastUsedAt')
    .sort({ lastUsedAt: -1, createdAt: -1 })
    .lean();
  return sessions.map((s) => ({ ...s, current: String(s._id) === String(currentSessionId) }));
}

export async function revokeSession(userId, sessionId) {
  if (!mongoose.isValidObjectId(sessionId)) throw new ApiError(400, 'Invalid session id', 'SESSION_INVALID_ID');
  const result = await Session.updateOne(
    { _id: sessionId, userId, isRevoked: false },
    { $set: { isRevoked: true, revokedAt: new Date() } },
  );
  if (!result.matchedCount) throw new ApiError(404, 'Session not found', 'SESSION_NOT_FOUND');
  return { ok: true };
}

// Erases the account's data. The User row stays, anonymised, so ids in logs don't dangle
// and the email/phone are free to sign up again.
export async function deleteAccount(userId, { password, confirmEmail }) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'Account not found', 'AUTH_ACCOUNT_NOT_FOUND');
  if (user.passwordHash) {
    if (!(await comparePassword(password || '', user.passwordHash))) {
      throw new ApiError(400, 'Password is incorrect', 'AUTH_WRONG_PASSWORD');
    }
  } else if (!user.email || (confirmEmail || '').trim().toLowerCase() !== user.email) {
    throw new ApiError(400, 'Type your account email to confirm', 'AUTH_CONFIRM_MISMATCH');
  }

  const owned = [
    Profile, ProfileView, Activity, Notification, Appointment, Lead, Device, OtpChallenge,
    PasswordResetToken, OAuthAccount, OnboardingDraft, OnboardingResumeToken, EnterpriseQuote, Membership, Session,
  ];
  await Promise.all([
    ...owned.map((Model) => Model.deleteMany({ userId: user._id })),
    Tenant.deleteMany({ ownerId: user._id }),
    user.email ? EmailOtp.deleteMany({ email: user.email }) : null,
  ]);

  await User.updateOne(
    { _id: user._id },
    {
      $set: { status: 'deleted', name: 'Deleted user', deletedAt: new Date() },
      $unset: {
        email: 1, phone: 1, passwordHash: 1, firstName: 1, lastName: 1, avatarUrl: 1,
        publishedProfileSlug: 1, lastLoginIp: 1,
      },
    },
    { strict: false },
  );
  return { ok: true };
}
