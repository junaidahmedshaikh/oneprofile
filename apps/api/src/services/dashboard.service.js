import mongoose from 'mongoose';
import { Activity } from '../models/Activity.js';
import { Lead } from '../models/Lead.js';
import { Notification } from '../models/Notification.js';
import { Appointment } from '../models/Appointment.js';
import { ProfileView } from '../models/ProfileView.js';
import { OnboardingDraft } from '../models/OnboardingDraft.js';
import { Profile } from '../models/Profile.js';
import { User } from '../models/User.js';

export async function getDashboardSummary(userIdParam) {
  // aggregate() does not cast like find(), so the JWT's string id must become an ObjectId
  const userId = new mongoose.Types.ObjectId(String(userIdParam));
  const user = await User.findById(userId);
  const profile = await Profile.findOne({ userId });

  const now = new Date();
  // UTC days, to match $dateToString below (local midnight shifted buckets off by a day outside UTC).
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // 1. Quick Statistics
  const totalViews = await ProfileView.countDocuments({ userId });
  
  // Visitor engagement recorded by the public page
  const [totalShares, enquiries, newEnquiries, eventCounts] = await Promise.all([
    Activity.countDocuments({ userId, type: 'card_shared' }),
    Lead.countDocuments({ userId }),
    Lead.countDocuments({ userId, status: 'new' }),
    Activity.aggregate([
      { $match: { userId, type: { $in: ['link_clicked', 'vcard_downloaded', 'qr_scanned', 'contact_clicked'] } } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
  ]);
  const events = Object.fromEntries(eventCounts.map((e) => [e._id, e.count]));
  
  // Daily views aggregation (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfDay.getTime() - i * 24 * 60 * 60 * 1000);
    return {
      date: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      timestamp: d,
      views: 0
    };
  }).reverse();

  const viewsData = await ProfileView.aggregate([
    {
      $match: {
        userId,
        createdAt: { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) }
      }
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 }
      }
    }
  ]);

  last7Days.forEach((day) => {
    const dateStr = day.timestamp.toISOString().split('T')[0];
    const match = viewsData.find((v) => v._id === dateStr);
    if (match) {
      day.views = match.count;
    }
    delete day.timestamp;
  });

  // 3. Business Health Score (0-100)
  const onboardingProgress = user?.onboardingProgress || 0;
  const healthScore = Math.min(100, Math.round(
    (onboardingProgress * 0.5) + // max 50
    (totalViews > 0 ? 50 : 0)    // max 50
  ));

  // 4. Subscription Tier
  const isPremium = false;
  const subscription = {
    tier: isPremium ? 'premium' : 'free',
    features: isPremium 
      ? ['Unlimited Profiles', 'Custom SEO Domains', 'Advanced Analytics', 'Unlimited AI Content']
      : ['1 Public Profile', 'Basic QR Code', 'Appointments & Booking'],
    quotaUsed: onboardingProgress >= 100 ? 1 : 0,
    quotaLimit: isPremium ? 999 : 1
  };

  // 5. Contextual AI Suggestions (Generated dynamically from real DB states)
  const aiSuggestions = [];
  if (onboardingProgress < 100) {
    aiSuggestions.push({
      id: 'onboarding_incomplete',
      title: 'Complete Profile Details',
      description: 'Your onboarding is incomplete. Finish setup to open digital booking widgets.',
      action: '/onboarding',
      urgency: 'high'
    });
  }
  if (profile) {
    const hasSocials = profile.socialLinks && Object.values(profile.socialLinks).some(Boolean);
    if (!hasSocials) {
      aiSuggestions.push({
        id: 'no_social_links',
        title: 'Connect Social Channels',
        description: 'Add social link connect buttons (LinkedIn, Twitter) to expand profile sharing handles.',
        action: '/identity',
        urgency: 'medium'
      });
    }
    if (!profile.bio && !profile.description) {
      aiSuggestions.push({
        id: 'no_bio_description',
        title: 'Add Biography Details',
        description: 'Your profile has no biography introduction. Write a short bio description to build trust.',
        action: '/identity',
        urgency: 'medium'
      });
    }
  }

  // 6. Dynamic Workspace Tasks Checklist
  const tasks = [
    { id: '1', title: 'Complete your onboarding setup', done: onboardingProgress >= 100 },
    { id: '2', title: 'Claim custom profile slug URL', done: !!profile?.slug },
    { id: '3', title: 'Connect professional contact details', done: !!profile?.contactDetails?.email || !!profile?.contactDetails?.phone },
    { id: '4', title: 'Receive first public profile view', done: totalViews > 0 }
  ];

  // 7. Popular Links (Aggregated from actual link clicked activities, no fallback)
  const popularLinksData = await Activity.aggregate([
    { $match: { userId, type: 'link_clicked' } },
    { $group: { _id: '$metadata.linkTitle', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 3 }
  ]);

  const popularLinks = popularLinksData.map((l) => ({
    title: l._id || 'Unknown Link',
    clicks: l.count,
    url: '#'
  }));

  // 8. Today's traffic insights summary
  const todayViews = await ProfileView.countDocuments({ userId, createdAt: { $gte: startOfDay } });
  const todayInsights = {
    viewsToday: todayViews,
    summaryText: todayViews > 0 
      ? `Your profile recorded ${todayViews} views today.`
      : 'Your profile has had no traffic views recorded today.'
  };

  return {
    user: {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      onboardingStatus: user?.onboardingStatus || 'not_started',
      onboardingProgress,
      profileType: profile?.profileType || 'business'
    },
    statistics: {
      profileViews: totalViews,
      cardShares: totalShares,
      enquiries,
      newEnquiries,
      linkClicks: events.link_clicked || 0,
      contactSaves: events.vcard_downloaded || 0,
      qrScans: events.qr_scanned || 0,
      contactClicks: events.contact_clicked || 0,
      skillsCount: profile?.skills?.length || 0,
      experienceCount: profile?.experience?.length || 0,
      certificationsCount: profile?.certifications?.length || 0,
      servicesCount: profile?.services?.length || 0,
      productsCount: profile?.products?.length || 0,
      teamSize: profile?.teamSize || 0
    },
    viewsChart: last7Days,
    healthScore,
    subscription,
    aiSuggestions,
    tasks,
    popularLinks,
    todayInsights
  };
}

export async function getRecentActivities(userId) {
  return Activity.find({ userId })
    .sort({ createdAt: -1 })
    .limit(10);
}

export async function getRecentAppointments(userId) {
  return Appointment.find({ userId })
    .sort({ dateTime: 1 })
    .limit(10);
}

export async function getRecentNotifications(userId) {
  return Notification.find({ userId })
    .sort({ createdAt: -1 })
    .limit(15);
}

export async function markNotificationAsRead(userId, notificationId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true },
    { new: true }
  );
}
