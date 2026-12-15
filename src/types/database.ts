export type ProfileStatus = 'active' | 'inactive' | 'suspended';
export type UserRole = 'admin' | 'editor' | 'user';
export type VideoProvider = 'cloudflare_stream' | 'youtube' | 'vimeo' | 'mp4';
export type VideoStatus = 'uploading' | 'processing' | 'ready' | 'failed';
export type DocumentType = 'cv' | 'certificate' | 'diploma' | 'other';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  status: ProfileStatus;
  role: UserRole;
  bio: string;
  avatar_url: string;
  location: string;
  professional_title: string;
  created_at: string;
  updated_at: string;
}

export interface PortfolioSettings {
  id: string;
  owner_name: string;
  logo_url: string;
  hero_title: string;
  hero_label: string;
  hero_subtitle: string;
  biography: string;
  expertise_one_title: string;
  expertise_one_description: string;
  expertise_two_title: string;
  expertise_two_description: string;
  portrait_url: string;
  cv_object_key: string;
  hero_primary_cta_text: string;
  hero_primary_cta_href: string;
  hero_secondary_cta_text: string;
  narrative_eyebrow: string;
  narrative_title: string;
  narrative_description: string;
  narrative_cta_text: string;
  narrative_cta_href: string;
  work_teaser_title: string;
  work_teaser_subtitle: string;
  work_teaser_cta_text: string;
  contact_title: string;
  contact_pill: string;
  contact_email: string;
  phone: string;
  updated_at: string;
  owner_name_ar?: string;
  hero_title_ar?: string;
  hero_label_ar?: string;
  hero_subtitle_ar?: string;
  biography_ar?: string;
  expertise_one_title_ar?: string;
  expertise_one_description_ar?: string;
  expertise_two_title_ar?: string;
  expertise_two_description_ar?: string;
  hero_primary_cta_text_ar?: string;
  hero_secondary_cta_text_ar?: string;
  narrative_eyebrow_ar?: string;
  narrative_title_ar?: string;
  narrative_description_ar?: string;
  narrative_cta_text_ar?: string;
  work_teaser_title_ar?: string;
  work_teaser_subtitle_ar?: string;
  work_teaser_cta_text_ar?: string;
  contact_title_ar?: string;
  contact_pill_ar?: string;
}

export interface Statistic {
  id: number;
  value: string;
  label: string;
  label_ar?: string;
  prefix: string;
  suffix: string;
  icon_name: string;
  sort_order: number;
  is_displayed: boolean;
  created_at: string;
  updated_at: string;
}

export interface VideoCategory {
  id: number;
  name: string;
  name_ar?: string;
  slug: string;
  description: string;
  description_ar?: string;
  sort_order: number;
  is_displayed: boolean;
  created_at: string;
}

export interface Video {
  id: number;
  category_id: number;
  name: string;
  name_ar?: string;
  description: string;
  description_ar?: string;
  provider: VideoProvider;
  video_url: string;
  fallback_video_url?: string;
  stream_uid: string;
  thumbnail_object_key: string;
  thumbnail_url: string;
  aspect_ratio: string;
  technology: string[];
  status: VideoStatus;
  is_displayed: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  category?: VideoCategory;
}

export interface FeaturedProject {
  id: number;
  video_id: number;
  custom_title: string;
  custom_title_ar?: string;
  custom_category: string;
  custom_category_ar?: string;
  custom_description: string;
  custom_description_ar?: string;
  custom_thumbnail_url: string;
  sort_order: number;
  is_displayed: boolean;
  created_at: string;
  video?: Video;
}

export interface Skill {
  id: number;
  name: string;
  name_ar?: string;
  category: string;
  category_ar?: string;
  proficiency: number | null;
  sort_order: number;
  is_displayed: boolean;
  created_at: string;
}

export interface DocumentRecord {
  id: number;
  name: string;
  document_type: DocumentType;
  object_key: string;
  is_displayed: boolean;
  created_at: string;
}

export interface SocialLink {
  id: number;
  platform: string;
  url: string;
  is_displayed: boolean;
  sort_order: number;
  created_at: string;
}

export interface Testimonial {
  id: number;
  quote: string;
  quote_ar?: string;
  author_name: string;
  author_name_ar?: string;
  author_title: string;
  author_title_ar?: string;
  avatar_url: string;
  is_displayed: boolean;
  sort_order: number;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  site_title: string;
  site_title_ar?: string;
  footer_year: string;
  privacy_policy: string;
  privacy_policy_ar?: string;
  terms_of_service: string;
  terms_of_service_ar?: string;
  updated_at: string;
}
