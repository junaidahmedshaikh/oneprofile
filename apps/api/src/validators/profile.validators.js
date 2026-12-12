import { z } from "zod";

const text = (max) => z.string().trim().max(max).optional();

// Links: only http(s), mailto and tel; a bare domain gets https:// so users can type "linkedin.com/in/x".
export function normalizeLink(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(v);
  if (!scheme) return `https://${v}`;
  return ["http", "https", "mailto", "tel"].includes(scheme[1].toLowerCase()) ? v : null;
}

const link = z
  .string()
  .max(500)
  .transform((v, ctx) => {
    const out = normalizeLink(v);
    if (out === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Links must start with http://, https://, mailto: or tel:" });
      return z.NEVER;
    }
    return out;
  })
  .optional();

// Images are Cloudinary URLs, or inline data URIs when Cloudinary is not configured.
const imageUrl = z
  .string()
  .max(7_000_000)
  .refine((v) => !v || /^https?:\/\//i.test(v) || v.startsWith("data:image/"), "Invalid image URL")
  .optional();

const RESERVED_SLUGS = new Set(["admin", "api", "app", "login", "signup", "dashboard", "identity", "onboarding", "pricing", "settings", "support", "help", "p", "www"]);

export function normalizeSlug(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const slug = z
  .string()
  .max(60)
  .transform((v, ctx) => {
    const s = normalizeSlug(v);
    if (!v) return undefined; // empty = keep current slug
    if (s.length < 3 || s.length > 40) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Profile URL must be 3 to 40 letters, numbers or dashes" });
      return z.NEVER;
    }
    if (RESERVED_SLUGS.has(s)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "This profile URL is reserved" });
      return z.NEVER;
    }
    return s;
  })
  .optional();

const count = (max) => z.number().int().min(0).max(max).nullable().optional();
const list = (max, itemMax = 80) => z.array(z.string().trim().max(itemMax)).max(max).optional();
const subId = z.string().max(40).optional(); // Mongo _id of existing sub-documents

const day = z.object({ open: text(5), close: text(5), enabled: z.boolean().optional() }).optional();

// Unknown keys (userId, qrCodeUrl, _id, timestamps...) are stripped, not stored.
export const profileUpdateSchema = z.object({
  slug,
  title: text(120),
  bio: text(3000),
  avatarUrl: imageUrl,
  coverImageUrl: imageUrl,
  logoUrl: imageUrl,
  languages: list(30),
  skills: list(60),
  certifications: list(40, 160),
  education: z
    .array(
      z.object({
        _id: subId,
        institution: z.string().trim().min(1).max(160),
        degree: text(120),
        field: text(120),
        startYear: text(20),
        endYear: text(20),
      }),
    )
    .max(20)
    .optional(),
  projects: z
    .array(z.object({ _id: subId, title: z.string().trim().min(1).max(120), description: text(2000), url: link }))
    .max(30)
    .optional(),
  achievements: list(30, 300),
  template: z.enum(['modern', 'executive']).optional(),
  companyName: text(120),
  headline: text(200),
  tagline: text(200),
  description: text(5000),
  gstNumber: text(20),
  registrationDetails: text(300),
  serviceArea: text(300),
  foundedYear: z.number().int().min(1800).max(2100).nullable().optional(),
  teamSize: count(1_000_000),
  visibility: z.enum(["public", "private", "unlisted"]).optional(),
  designation: text(120),
  yearsOfExperience: count(80),
  practiceName: text(120),
  department: text(120),
  workLocation: text(120),
  industry: text(120),
  experience: z
    .array(
      z.object({
        _id: subId,
        title: text(120),
        company: text(120),
        location: text(120),
        startDate: text(20),
        endDate: text(20),
        current: z.boolean().optional(),
        description: text(2000),
      }),
    )
    .max(50)
    .optional(),
  services: z
    .array(z.object({ _id: subId, title: text(120), description: text(2000), price: text(40) }))
    .max(100)
    .optional(),
  products: z
    .array(z.object({ _id: subId, title: text(120), description: text(2000), price: text(40), imageUrl }))
    .max(100)
    .optional(),
  socialLinks: z
    .object({
      linkedin: link,
      twitter: link,
      github: link,
      website: link,
      instagram: link,
      facebook: link,
      youtube: link,
      customLinks: z.array(z.object({ _id: subId, title: text(120), url: link })).max(30).optional(),
    })
    .optional(),
  contactDetails: z
    .object({
      email: z.union([z.literal(""), z.string().trim().toLowerCase().email().max(254)]).optional(),
      phone: text(30),
      whatsAppNumber: text(30),
    })
    .optional(),
  workingHours: z
    .object({ monday: day, tuesday: day, wednesday: day, thursday: day, friday: day, saturday: day, sunday: day })
    .optional(),
  location: z
    .object({ address: text(300), city: text(120), country: text(120), mapsEmbedUrl: link })
    .optional(),
  seo: z
    .object({ metaTitle: text(120), metaDescription: text(320), keywords: list(30, 60) })
    .optional(),
});

export const imageUploadSchema = z.object({
  dataUri: z.string().startsWith("data:image/", "Image must be an image data URI").max(7_000_000),
});
