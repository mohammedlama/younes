import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(160),
  message: z.string().trim().min(1, 'Project details are required').max(2000),
  _honey: z.string().optional().default(''),
  turnstileToken: z.string().optional().default(''),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
  turnstileToken: z.string().optional().default(''),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1).max(120),
  professional_title: z.string().trim().max(160),
  bio: z.string().trim().max(2000),
  location: z.string().trim().max(120),
  avatar_url: z.string().trim().max(500),
  contact_email: z.string().trim().email().or(z.literal('')).optional(),
  phone: z.string().trim().max(50).optional(),
});

export const heroSettingsSchema = z.object({
  owner_name: z.string().trim().min(1).max(80),
  hero_label: z.string().trim().min(1).max(120),
  hero_title: z.string().trim().min(1).max(120),
  hero_subtitle: z.string().trim().max(300).default(''),
  biography: z.string().trim().min(1).max(2000),
  expertise_one_title: z.string().trim().min(1).max(120),
  expertise_one_description: z.string().trim().min(1).max(500),
  expertise_two_title: z.string().trim().min(1).max(120),
  expertise_two_description: z.string().trim().min(1).max(500),
  portrait_url: z.string().trim().max(500),
  cv_object_key: z.string().trim().max(300).default(''),
  hero_primary_cta_text: z.string().trim().min(1).max(80),
  hero_primary_cta_href: z.string().trim().min(1).max(300),
  hero_secondary_cta_text: z.string().trim().min(1).max(80),
  narrative_eyebrow: z.string().trim().max(120).optional(),
  narrative_title: z.string().trim().max(120).optional(),
  narrative_description: z.string().trim().max(1000).optional(),
  narrative_cta_text: z.string().trim().max(80).optional(),
  narrative_cta_href: z.string().trim().max(300).optional(),
});

export const statisticSchema = z.object({
  value: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(120),
  prefix: z.string().trim().max(20).default(''),
  suffix: z.string().trim().max(20).default(''),
  icon_name: z.string().trim().min(1).max(50).default('award'),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_displayed: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens only'),
  description: z.string().trim().max(400).default(''),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_displayed: z.boolean().default(true),
});

export const videoSchema = z.object({
  category_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).default(''),
  provider: z.enum(['cloudflare_stream', 'youtube', 'vimeo', 'mp4']),
  video_url: z.string().trim().max(800).default(''),
  stream_uid: z.string().trim().max(128).default(''),
  thumbnail_object_key: z.string().trim().max(300).default(''),
  thumbnail_url: z.string().trim().max(800).default(''),
  aspect_ratio: z.string().trim().max(20).default('9:16'),
  technology: z.array(z.string().trim().max(40)).default([]),
  status: z.enum(['uploading', 'processing', 'ready', 'failed']).default('ready'),
  is_displayed: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const featuredProjectSchema = z.object({
  video_id: z.coerce.number().int().positive(),
  custom_title: z.string().trim().max(200).default(''),
  custom_category: z.string().trim().max(100).default(''),
  custom_description: z.string().trim().max(1000).default(''),
  custom_thumbnail_url: z.string().trim().max(800).default(''),
  sort_order: z.coerce.number().int().min(0).max(99).default(1),
  is_displayed: z.boolean().default(true),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(100).default('General'),
  proficiency: z.coerce.number().int().min(0).max(100).nullable().optional(),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_displayed: z.boolean().default(true),
});

export const documentSchema = z.object({
  name: z.string().trim().min(1).max(160),
  document_type: z.enum(['cv', 'certificate', 'diploma', 'other']),
  object_key: z.string().trim().min(1).max(300),
  is_displayed: z.boolean().default(true),
});

export const socialLinkSchema = z.object({
  platform: z.string().trim().min(1).max(60),
  url: z.string().trim().url('Must be a valid URL').max(500),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_displayed: z.boolean().default(true),
});

export const testimonialSchema = z.object({
  quote: z.string().trim().min(1).max(1000),
  author_name: z.string().trim().min(1).max(120),
  author_title: z.string().trim().min(1).max(120),
  avatar_url: z.string().trim().max(500).default('/assets/younes_professional.png'),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_displayed: z.boolean().default(true),
});

export const siteSettingsSchema = z.object({
  site_title: z.string().trim().min(1).max(160),
  footer_year: z.string().trim().min(4).max(10),
  privacy_policy: z.string().trim().max(20000),
  terms_of_service: z.string().trim().max(20000),
  contact_email: z.string().trim().email().optional(),
  phone: z.string().trim().max(50).optional(),
  work_teaser_title: z.string().trim().max(120).optional(),
  work_teaser_subtitle: z.string().trim().max(400).optional(),
  contact_title: z.string().trim().max(120).optional(),
  contact_pill: z.string().trim().max(40).optional(),
});
