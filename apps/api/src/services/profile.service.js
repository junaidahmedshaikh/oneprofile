import { Profile } from '../models/Profile.js';
import { OnboardingDraft } from '../models/OnboardingDraft.js';
import { User } from '../models/User.js';
import { ProfileView } from '../models/ProfileView.js';
import { Activity } from '../models/Activity.js';
import { ApiError } from '../utils/apiError.js';
import { uploadLogoDataUri, uploadCoverDataUri } from "./storage/cloudinary.service.js";
import { env } from "../config/env.js";
import QRCode from "qrcode";
import { sha256 } from "../utils/crypto.js";

/**
 * Generate a unique slug based on a user's name or company name
 */
async function generateUniqueSlug(baseName, userId) {
  let slug = baseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  
  if (!slug) slug = 'profile';

  let exists = await Profile.findOne({ slug, userId: { $ne: userId } });
  let attempt = 1;
  let uniqueSlug = slug;

  while (exists) {
    uniqueSlug = `${slug}-${attempt}`;
    exists = await Profile.findOne({ slug: uniqueSlug, userId: { $ne: userId } });
    attempt++;
  }

  return uniqueSlug;
}

/**
 * Get or create profile for the authenticated user.
 * Imports defaults from onboarding draft if no profile exists.
 */
export async function getOrCreateProfile(userId) {
  let profile = await Profile.findOne({ userId });
  if (profile) {
    if (!profile.profileType) {
      if (profile.professionalCategory || (profile.skills && profile.skills.length > 0) || (profile.experience && profile.experience.length > 0)) {
        profile.profileType = 'professional';
      } else {
        profile.profileType = 'business';
      }
      await profile.save();
    }
    return profile;
  }

  // No profile found, check onboarding draft to carry over settings
  const draft = await OnboardingDraft.findOne({ userId });
  const user = await User.findById(userId);

  const baseName = draft?.profileType === 'professional'
    ? draft?.personalDetails?.title || user.name
    : draft?.companyDetails?.companyName || user.name;
  const slug = await generateUniqueSlug(baseName, userId);

  profile = await Profile.create({
    userId,
    slug,
    profileType: draft?.profileType || 'business',
    industry: draft?.industry?.label || '',
    businessCategory: draft?.businessCategory?.label || '',
    professionalCategory: draft?.professionalCategory?.label || '',
    designation: draft?.personalDetails?.designation || '',
    yearsOfExperience: draft?.personalDetails?.yearsOfExperience || null,
    practiceName: draft?.personalDetails?.practiceName || '',
    department: draft?.personalDetails?.department || '',
    workLocation: draft?.personalDetails?.workLocation || '',

    title: draft?.profileType === 'business'
      ? draft?.companyDetails?.companyName || (user.firstName ? `${user.firstName} ${user.lastName}`.trim() : user.name)
      : draft?.personalDetails?.title || (user.firstName ? `${user.firstName} ${user.lastName}`.trim() : user.name),
    bio: draft?.companyDetails?.bio || draft?.companyDetails?.description || draft?.personalDetails?.bio || '',
    avatarUrl: draft?.profileType === 'professional' ? draft?.personalDetails?.avatarUrl || user.avatarUrl || '' : user.avatarUrl || '',
    coverImageUrl: draft?.profileType === 'professional' ? draft?.personalDetails?.coverImageUrl || '' : '',
    languages: draft?.personalDetails?.languages || [],
    skills: draft?.personalDetails?.skills || [],
    certifications: draft?.personalDetails?.certifications || [],
    experience: draft?.experience || [],

    companyName: draft?.companyDetails?.companyName || '',
    headline: draft?.companyDetails?.tagline || draft?.aiContent?.headline || '',
    tagline: draft?.companyDetails?.tagline || draft?.aiContent?.headline || '',
    description: draft?.companyDetails?.description || '',
    logoUrl: draft?.logo?.url || '',
    gstNumber: draft?.companyDetails?.gstNumber || '',
    registrationDetails: draft?.companyDetails?.registrationDetails || '',
    serviceArea: draft?.companyDetails?.serviceArea || '',
    foundedYear: draft?.companyDetails?.foundedYear || null,
    teamSize: draft?.companyDetails?.teamSize || null,

    theme: draft?.theme || { key: 'aurora', name: 'Aurora', primary: '#4F8CFF', accent: '#22D3EE', mode: 'dark' },
    contactDetails: {
      email: draft?.contactDetails?.email || draft?.companyDetails?.email || user.email || '',
      phone: draft?.contactDetails?.phone || draft?.companyDetails?.phone || user.phone || '',
      whatsAppNumber:
        draft?.contactDetails?.whatsAppNumber ||
        draft?.companyDetails?.whatsAppNumber ||
        draft?.contactDetails?.phone ||
        draft?.companyDetails?.phone ||
        '',
    },
    socialLinks: draft?.socialLinks || {
      linkedin: '',
      twitter: '',
      github: '',
      website: '',
      instagram: '',
      facebook: '',
      youtube: '',
      customLinks: []
    },
    location: {
      address: draft?.contactDetails?.address || '',
      city: draft?.companyDetails?.city || draft?.contactDetails?.city || '',
      country: draft?.companyDetails?.country || draft?.contactDetails?.country || '',
      mapsEmbedUrl: draft?.contactDetails?.mapsEmbedUrl || ''
    }
  });

  // Update user model published slug reference
  user.publishedProfileSlug = slug;
  await user.save();

  return populateShareAssets(profile);
}

/**
 * Save/update the user's profile details.
 */
export async function updateProfile(userId, updateData) {
  let profile = await Profile.findOne({ userId });
  if (!profile) {
    profile = await getOrCreateProfile(userId);
  }

  // If slug is empty or missing, delete it so it doesn't overwrite with an empty string
  if (!updateData.slug) {
    delete updateData.slug;
  } else if (updateData.slug !== profile.slug) {
    const slug = updateData.slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const exists = await Profile.findOne({ slug, userId: { $ne: userId } });
    if (exists) {
      throw new ApiError(400, 'Profile slug is already claimed by another user');
    }
    updateData.slug = slug;
    updateData.previousSlugs = [profile.slug, ...(profile.previousSlugs || [])]
      .filter((s, i, all) => s && s !== slug && all.indexOf(s) === i)
      .slice(0, 10);
    
    // Sync to user collection
    await User.findByIdAndUpdate(userId, { publishedProfileSlug: slug });
  }

  // Update profile fields
  Object.assign(profile, updateData);
  await profile.save();

  return populateShareAssets(profile);
}

const BOT_UA =
  /bot|crawler|spider|facebookexternalhit|whatsapp|telegram|slack|discord|linkedin|twitter|embedly|pinterest|skype|vkshare|applebot|bingpreview|headless|lighthouse/i;

// Visitor id for counting: a keyed hash, so raw IP addresses are never stored.
const visitorKey = (ip, ua) => sha256(`${env.JWT_REFRESH_SECRET}|${ip || ''}|${ua || ''}`);
const VIEW_DEDUPE_MS = 30 * 60 * 1000;

/**
 * Fetch a public profile by its slug.
 * Records a page view and visitor activity in the background.
 */
// Current URL first; otherwise an old one this profile used before a rename.
export async function findProfileBySlug(slug, select) {
  const query = (filter) => (select ? Profile.findOne(filter).select(select) : Profile.findOne(filter));
  return (await query({ slug })) || (await query({ previousSlugs: slug }));
}

export async function getPublicProfile(slug, visitorIp, userAgent, referrer) {
  const profile = await findProfileBySlug(slug);
  if (!profile) {
    throw new ApiError(404, 'Profile page not found');
  }

  if (profile.visibility === 'private') {
    throw new ApiError(403, 'This profile is set to private');
  }

  // Log view statistics in background (non-blocking); crawlers and link previews are not views.
  if (!BOT_UA.test(userAgent || '')) (async () => {
    try {
      const visitor = visitorKey(visitorIp, userAgent);
      // One view per visitor per 30 minutes, so refreshes don't inflate counts.
      const recent = await ProfileView.exists({
        userId: profile.userId,
        visitorIp: visitor,
        createdAt: { $gt: new Date(Date.now() - VIEW_DEDUPE_MS) },
      });
      if (recent) return;
      await ProfileView.create({
        userId: profile.userId,
        visitorIp: visitor,
        userAgent,
        referrer: referrer || 'direct'
      });

      await Activity.create({
        userId: profile.userId,
        type: 'profile_view',
        description: `Profile viewed by visitor from ${referrer || 'direct'}`,
        metadata: { referrer, userAgent }
      });
    } catch (e) {
      // Sliently fail stats background log
    }
  })();

  // Visitors get the page content, not the owner's internal account id.
  const { userId: _owner, __v, previousSlugs: _old, ...publicFields } = (await populateShareAssets(profile)).toObject();
  return publicFields;
}

export async function uploadProfileAvatar(userId, dataUri) {
  const profile = await Profile.findOne({ userId });
  if (!profile) {
    throw new ApiError(404, 'Profile not found');
  }
  const result = await uploadLogoDataUri(dataUri);
  
  if (profile.profileType === 'professional') {
    profile.avatarUrl = result.secure_url;
  } else {
    profile.logoUrl = result.secure_url;
  }
  await profile.save();
  return populateShareAssets(profile);
}

export async function uploadProfileCover(userId, dataUri) {
  const profile = await Profile.findOne({ userId });
  if (!profile) {
    throw new ApiError(404, 'Profile not found');
  }
  const result = await uploadCoverDataUri(dataUri);
  profile.coverImageUrl = result.secure_url;
  await profile.save();
  return populateShareAssets(profile);
}

// QR images depend only on the URL; cache them instead of re-rendering on every page view.
const qrCache = new Map();
const QR_CACHE_MAX = 1000;
async function qrFor(publicUrl) {
  if (qrCache.has(publicUrl)) return qrCache.get(publicUrl);
  // ?src=qr lets the public page count scans of this code.
  const png = await QRCode.toDataURL(`${publicUrl}?src=qr`, { margin: 1, width: 400, color: { dark: '#000000', light: '#ffffff' } });
  if (qrCache.size >= QR_CACHE_MAX) qrCache.delete(qrCache.keys().next().value); // drop the oldest
  qrCache.set(publicUrl, png);
  return png;
}

export async function populateShareAssets(profile) {
  if (!profile) return profile;

  const publicUrl = `${env.CLIENT_URL || 'http://localhost:5173'}/p/${profile.slug}`;
  profile.publicProfileUrl = publicUrl;

  try {
    profile.qrCodeUrl = await qrFor(publicUrl);
  } catch (err) {
    // Fail silently
  }

  return profile;
}

// vCard text escaping (RFC 6350): a newline in a field must not start a new property.
const esc = (v) => String(v ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const oneLine = (v) => String(v ?? '').replace(/[\r\n]+/g, ' '); // URIs and numbers: no escaping, just no line breaks

export async function getVCard(slug) {
  const profile = await findProfileBySlug(slug);
  if (!profile) {
    throw new ApiError(404, 'Profile not found');
  }
  if (profile.visibility === 'private') {
    throw new ApiError(403, 'This profile is set to private');
  }

  const isProd = profile.profileType === 'professional';
  const name = isProd ? (profile.title || 'Professional') : (profile.companyName || 'Business');
  const org = isProd ? (profile.companyName || '') : (profile.companyName || '');
  const title = isProd ? (profile.designation || '') : '';
  const email = profile.contactDetails?.email || '';
  const phone = profile.contactDetails?.phone || '';
  const whatsapp = profile.contactDetails?.whatsAppNumber || '';
  const website = profile.socialLinks?.website || '';
  const address = profile.location?.address || '';

  const parts = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${esc(name)}`,
  ];

  if (org) parts.push(`ORG:${esc(org)}`);
  if (title) parts.push(`TITLE:${esc(title)}`);
  if (phone) parts.push(`TEL;TYPE=CELL:${oneLine(phone)}`);
  if (whatsapp) parts.push(`TEL;TYPE=WORK,MSG:${oneLine(whatsapp)}`);
  if (email) parts.push(`EMAIL;TYPE=PREF,INTERNET:${esc(email)}`);
  if (website) parts.push(`URL:${oneLine(website)}`);
  if (address) {
    const city = profile.location?.city || '';
    const country = profile.location?.country || '';
    parts.push(`ADR;TYPE=WORK:;;${esc(address)};${esc(city)};;${esc(country)}`);
  }

  parts.push('END:VCARD');
  
  return {
    filename: `${name.replace(/[^a-zA-Z0-9]+/g, '_')}.vcf`,
    content: parts.join('\r\n')
  };
}


