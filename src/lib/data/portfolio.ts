import { unstable_cache } from 'next/cache';
import { createSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { createR2PresignedStreamUrl, isR2Configured } from '@/lib/cloudflare/r2';
import { buildStreamPlaybackUrls } from '@/lib/cloudflare/stream';
import { getDictionary, type Locale } from '@/lib/i18n';
import {
  buildSignedVideoPlayUrl,
  extractR2VideoObjectKey,
} from '@/lib/security/video-token';
import type {
  DocumentRecord,
  FeaturedProject,
  PortfolioSettings,
  SiteSettings,
  Skill,
  SocialLink,
  Statistic,
  Testimonial,
  Video,
  VideoCategory,
} from '@/types/database';

export interface PublicPortfolioData {
  settings: PortfolioSettings;
  siteSettings: SiteSettings;
  statistics: Statistic[];
  socialLinks: SocialLink[];
  testimonial: Testimonial | null;
  featuredProjects: FeaturedProject[];
  categories: VideoCategory[];
  videos: Video[];
  skills: Skill[];
  publicDocuments: DocumentRecord[];
  source: 'supabase' | 'fallback';
}

function getFallbackSettings(locale: Locale): PortfolioSettings {
  const t = getDictionary(locale);
  return {
    id: 'fallback',
    owner_name: t.common.brand,
    logo_url: '',
    hero_title: t.home.heroTitle,
    hero_label: t.home.heroLabel,
    hero_subtitle: '',
    biography: t.home.biography,
    expertise_one_title: t.home.expertiseOneTitle,
    expertise_one_description: t.home.expertiseOneDescription,
    expertise_two_title: t.home.expertiseTwoTitle,
    expertise_two_description: t.home.expertiseTwoDescription,
    portrait_url: '/assets/hero_portrait.png',
    cv_object_key: '',
    hero_primary_cta_text: t.home.primaryCta,
    hero_primary_cta_href: '#studio',
    hero_secondary_cta_text: t.home.secondaryCta,
    narrative_eyebrow: t.home.narrativeEyebrow,
    narrative_title: t.home.narrativeTitle,
    narrative_description: t.home.narrativeDescription,
    narrative_cta_text: t.home.narrativeCta,
    narrative_cta_href: '/work',
    work_teaser_title: t.home.workTeaserTitle,
    work_teaser_subtitle: t.home.workTeaserSubtitle,
    work_teaser_cta_text: t.home.workTeaserCta,
    contact_title: `${t.contact.titleLine1} ${t.contact.titleLine2}`,
    contact_pill: t.contact.pill,
    contact_email: 'YOUNESMMR10@GMAIL.COM',
    phone: '+213 6 57 60 15 52',
    updated_at: new Date().toISOString(),
  };
}

function getFallbackSiteSettings(locale: Locale): SiteSettings {
  const t = getDictionary(locale);
  return {
    id: 1,
    site_title: t.work.pageTitle,
    footer_year: '2026',
    privacy_policy: t.legal.privacyDefault,
    terms_of_service: t.legal.termsDefault,
    updated_at: new Date().toISOString(),
  };
}

function getFallbackStats(locale: Locale): Statistic[] {
  const t = getDictionary(locale);
  return [
    { id: 1, value: '50K', label: t.home.stats.minutes, prefix: '', suffix: '+', icon_name: 'award', sort_order: 1, is_displayed: true, created_at: '', updated_at: '' },
    { id: 2, value: '98', label: t.home.stats.satisfaction, prefix: '', suffix: '%', icon_name: 'users', sort_order: 2, is_displayed: true, created_at: '', updated_at: '' },
    { id: 3, value: '200', label: t.home.stats.commercials, prefix: '', suffix: '+', icon_name: 'film', sort_order: 3, is_displayed: true, created_at: '', updated_at: '' },
    { id: 4, value: '30M', label: t.home.stats.views, prefix: '', suffix: '+', icon_name: 'globe', sort_order: 4, is_displayed: true, created_at: '', updated_at: '' },
  ];
}

function getFallbackCategories(locale: Locale): VideoCategory[] {
  const t = getDictionary(locale);
  return [
    { id: 1, name: t.work.categories.freelancing, slug: 'freelancing', description: 'v21, v22, v23', sort_order: 1, is_displayed: true, created_at: '' },
    { id: 2, name: t.work.categories.business, slug: 'business', description: 'v11 (2), v12, v13', sort_order: 2, is_displayed: true, created_at: '' },
    { id: 3, name: t.work.categories.learning, slug: 'learning', description: 'v31, v32, v33', sort_order: 3, is_displayed: true, created_at: '' },
    { id: 4, name: t.work.categories['high-school-education'], slug: 'high-school-education', description: 'v1, v2, v3', sort_order: 4, is_displayed: true, created_at: '' },
  ];
}

const R2_VIDEOS_BASE = `${(
  process.env.R2_PUBLIC_BASE_URL || 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev'
).replace(/\/$/, '')}/videos/`;

const FALLBACK_VIDEOS: Video[] = [
  { id: 1, category_id: 1, name: 'v21.mp4', description: 'Editing is an art and editors are artists.', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v21.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['Premiere Pro'], status: 'ready', is_displayed: true, sort_order: 1, created_at: '', updated_at: '' },
  { id: 2, category_id: 1, name: 'v22.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v22.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['Premiere Pro'], status: 'ready', is_displayed: true, sort_order: 2, created_at: '', updated_at: '' },
  { id: 3, category_id: 1, name: 'V23.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}V23.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['Premiere Pro'], status: 'ready', is_displayed: true, sort_order: 3, created_at: '', updated_at: '' },
  { id: 4, category_id: 2, name: 'v11 (2).mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v11%20(2).mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['Premiere Pro'], status: 'ready', is_displayed: true, sort_order: 1, created_at: '', updated_at: '' },
  { id: 5, category_id: 2, name: 'v12.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v12.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['Premiere Pro'], status: 'ready', is_displayed: true, sort_order: 2, created_at: '', updated_at: '' },
  { id: 6, category_id: 2, name: 'v13.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v13.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['Premiere Pro'], status: 'ready', is_displayed: true, sort_order: 3, created_at: '', updated_at: '' },
  { id: 7, category_id: 3, name: 'v31.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v31.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['After Effects'], status: 'ready', is_displayed: true, sort_order: 1, created_at: '', updated_at: '' },
  { id: 8, category_id: 3, name: 'v32.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v32.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['After Effects'], status: 'ready', is_displayed: true, sort_order: 2, created_at: '', updated_at: '' },
  { id: 9, category_id: 3, name: 'v33.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v33.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['After Effects'], status: 'ready', is_displayed: true, sort_order: 3, created_at: '', updated_at: '' },
  { id: 10, category_id: 4, name: 'v1.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v1.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['Premiere Pro'], status: 'ready', is_displayed: true, sort_order: 1, created_at: '', updated_at: '' },
  { id: 11, category_id: 4, name: 'v2.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v2.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['Premiere Pro'], status: 'ready', is_displayed: true, sort_order: 2, created_at: '', updated_at: '' },
  { id: 12, category_id: 4, name: 'v3.mp4', description: '', provider: 'mp4', video_url: `${R2_VIDEOS_BASE}v3.mp4`, stream_uid: '', thumbnail_object_key: '', thumbnail_url: '', aspect_ratio: '9:16', technology: ['Premiere Pro'], status: 'ready', is_displayed: true, sort_order: 3, created_at: '', updated_at: '' },
];

const FALLBACK_TEA_VIDEO: Video = {
  id: 13,
  category_id: 3,
  name: 'tea-story.mp4',
  description: 'Exploring the timeless story of tea in a minimal edit.',
  provider: 'mp4',
  video_url: `${R2_VIDEOS_BASE}tea-story.mp4`,
  stream_uid: '',
  thumbnail_object_key: '',
  thumbnail_url: '',
  aspect_ratio: '9:16',
  technology: ['After Effects'],
  status: 'ready',
  is_displayed: false,
  sort_order: 4,
  created_at: '',
  updated_at: '',
};

function getFallbackFeatured(locale: Locale): FeaturedProject[] {
  const t = getDictionary(locale);
  return [
    {
      id: 1,
      video_id: 1,
      custom_title: t.home.featured1Title,
      custom_category: t.home.featured1Category,
      custom_description: '',
      custom_thumbnail_url: '',
      sort_order: 1,
      is_displayed: true,
      created_at: '',
      video: FALLBACK_VIDEOS[0],
    },
    {
      id: 2,
      video_id: 13,
      custom_title: t.home.featured2Title,
      custom_category: t.home.featured2Category,
      custom_description: '',
      custom_thumbnail_url: '',
      sort_order: 2,
      is_displayed: true,
      created_at: '',
      video: FALLBACK_TEA_VIDEO,
    },
  ];
}

const FALLBACK_SOCIALS: SocialLink[] = [
  { id: 1, platform: 'LINKEDIN', url: 'https://linkedin.com/in/younes-mammeri-8a32aa353', is_displayed: true, sort_order: 1, created_at: '' },
  { id: 2, platform: 'YOUTUBE', url: '#', is_displayed: true, sort_order: 2, created_at: '' },
  { id: 3, platform: 'INSTAGRAM', url: 'https://www.instagram.com/nex_edits12/', is_displayed: true, sort_order: 3, created_at: '' },
];

function getFallbackTestimonial(locale: Locale): Testimonial {
  const t = getDictionary(locale);
  return {
    id: 1,
    quote: t.home.testimonialQuote,
    author_name: t.home.testimonialAuthor,
    author_title: t.home.testimonialRole,
    avatar_url: '/assets/younes_professional.png',
    is_displayed: true,
    sort_order: 1,
    created_at: '',
  };
}

export function formatCleanVideoTitle(rawTitle: string, locale: Locale = 'en'): string {
  const dict = getDictionary(locale);
  const cleaned = rawTitle
    .replace(/\.[a-z0-9]{2,4}$/i, '')
    .replace(/#\S+/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]+/gu, ' ')
    .replace(/[_\s]+/g, ' ')
    .trim();

  if (!cleaned || /^testimonial\s*(edited)?$/i.test(cleaned)) {
    return dict.work.testimonialTitle;
  }

  return cleaned;
}

function enrichVideoForPlayback(
  video: Video,
  locale: Locale,
  presignedUrlMap: Map<string, string>
): Video {
  let base = video;

  if (video.provider === 'cloudflare_stream' && video.stream_uid) {
    const urls = buildStreamPlaybackUrls(video.stream_uid);
    base = {
      ...video,
      video_url: urls.hlsUrl,
      thumbnail_url: video.thumbnail_url || urls.thumbnailUrl,
    };
  } else if (video.provider === 'mp4') {
    const objectKey = extractR2VideoObjectKey(video.video_url || '');
    if (objectKey) {
      const fallbackUrl = buildSignedVideoPlayUrl(video.id);
      base = {
        ...video,
        video_url: presignedUrlMap.get(objectKey) || fallbackUrl,
        fallback_video_url: fallbackUrl,
      };
    }
  }

  if (locale === 'ar') {
    const arName = base.name_ar?.trim();
    return {
      ...base,
      name: arName || formatCleanVideoTitle(base.name, 'ar'),
      description: base.description_ar?.trim() || base.description,
    };
  }
  return {
    ...base,
    name: formatCleanVideoTitle(base.name, 'en'),
  };
}

function localizePortfolioSettings(raw: PortfolioSettings, locale: Locale): PortfolioSettings {
  if (locale !== 'ar') return raw;
  const fallback = getFallbackSettings('ar');
  return {
    ...raw,
    owner_name: raw.owner_name_ar?.trim() || fallback.owner_name,
    hero_title: raw.hero_title_ar?.trim() || fallback.hero_title,
    hero_label: raw.hero_label_ar?.trim() || fallback.hero_label,
    hero_subtitle: raw.hero_subtitle_ar?.trim() || raw.hero_subtitle,
    biography: raw.biography_ar?.trim() || fallback.biography,
    expertise_one_title: raw.expertise_one_title_ar?.trim() || fallback.expertise_one_title,
    expertise_one_description:
      raw.expertise_one_description_ar?.trim() || fallback.expertise_one_description,
    expertise_two_title: raw.expertise_two_title_ar?.trim() || fallback.expertise_two_title,
    expertise_two_description:
      raw.expertise_two_description_ar?.trim() || fallback.expertise_two_description,
    hero_primary_cta_text:
      raw.hero_primary_cta_text_ar?.trim() || fallback.hero_primary_cta_text,
    hero_secondary_cta_text:
      raw.hero_secondary_cta_text_ar?.trim() || fallback.hero_secondary_cta_text,
    narrative_eyebrow: raw.narrative_eyebrow_ar?.trim() || fallback.narrative_eyebrow,
    narrative_title: raw.narrative_title_ar?.trim() || fallback.narrative_title,
    narrative_description: raw.narrative_description_ar?.trim() || fallback.narrative_description,
    narrative_cta_text: raw.narrative_cta_text_ar?.trim() || fallback.narrative_cta_text,
    work_teaser_title: raw.work_teaser_title_ar?.trim() || fallback.work_teaser_title,
    work_teaser_subtitle: raw.work_teaser_subtitle_ar?.trim() || fallback.work_teaser_subtitle,
    work_teaser_cta_text: raw.work_teaser_cta_text_ar?.trim() || fallback.work_teaser_cta_text,
    contact_title: raw.contact_title_ar?.trim() || fallback.contact_title,
    contact_pill: raw.contact_pill_ar?.trim() || fallback.contact_pill,
  };
}

interface RawPortfolioRows {
  settings: PortfolioSettings | null;
  siteSettings: SiteSettings | null;
  statistics: Statistic[];
  socialLinks: SocialLink[];
  testimonials: Testimonial[];
  featuredProjects: FeaturedProject[];
  categories: VideoCategory[];
  videos: Video[];
  skills: Skill[];
  documents: DocumentRecord[];
}

const fetchCachedRawPortfolio = unstable_cache(
  async (): Promise<RawPortfolioRows> => {
    const db = createSupabaseAdminClient();
    const [
      settingsRes,
      siteRes,
      statsRes,
      socialsRes,
      testimonialsRes,
      featuredRes,
      categoriesRes,
      videosRes,
      skillsRes,
    ] = await Promise.all([
      db
        .from('portfolio_settings')
        .select(
          'id, owner_name, logo_url, hero_title, hero_label, hero_subtitle, biography, expertise_one_title, expertise_one_description, expertise_two_title, expertise_two_description, portrait_url, cv_object_key, hero_primary_cta_text, hero_primary_cta_href, hero_secondary_cta_text, narrative_eyebrow, narrative_title, narrative_description, narrative_cta_text, narrative_cta_href, work_teaser_title, work_teaser_subtitle, work_teaser_cta_text, contact_title, contact_pill, contact_email, phone, updated_at'
        )
        .limit(1)
        .maybeSingle(),
      db
        .from('site_settings')
        .select('id, site_title, footer_year, privacy_policy, terms_of_service, updated_at')
        .limit(1)
        .maybeSingle(),
      db
        .from('statistics')
        .select('id, value, label, prefix, suffix, icon_name, sort_order, is_displayed')
        .eq('is_displayed', true)
        .order('sort_order', { ascending: true }),
      db
        .from('social_links')
        .select('id, platform, url, sort_order, is_displayed')
        .eq('is_displayed', true)
        .order('sort_order', { ascending: true }),
      db
        .from('testimonials')
        .select('id, quote, author_name, author_title, avatar_url, sort_order, is_displayed')
        .eq('is_displayed', true)
        .order('sort_order', { ascending: true })
        .limit(1),
      db
        .from('featured_projects')
        .select(
          'id, video_id, custom_title, custom_category, custom_description, custom_thumbnail_url, sort_order, is_displayed, video:videos(id, category_id, name, description, provider, video_url, stream_uid, thumbnail_url, status, is_displayed)'
        )
        .eq('is_displayed', true)
        .order('sort_order', { ascending: true })
        .limit(2),
      db
        .from('video_categories')
        .select('id, name, slug, description, sort_order, is_displayed')
        .eq('is_displayed', true)
        .order('sort_order', { ascending: true }),
      db
        .from('videos')
        .select(
          'id, category_id, name, description, provider, video_url, stream_uid, thumbnail_url, aspect_ratio, technology, status, is_displayed, sort_order'
        )
        .eq('is_displayed', true)
        .eq('status', 'ready')
        .order('sort_order', { ascending: true }),
      db
        .from('skills')
        .select('id, name, category, proficiency, sort_order, is_displayed')
        .eq('is_displayed', true)
        .order('sort_order', { ascending: true }),
    ]);

    return {
      settings: (settingsRes.data as unknown as PortfolioSettings) || null,
      siteSettings: (siteRes.data as unknown as SiteSettings) || null,
      statistics: (statsRes.data as unknown as Statistic[]) || [],
      socialLinks: (socialsRes.data as unknown as SocialLink[]) || [],
      testimonials: (testimonialsRes.data as unknown as Testimonial[]) || [],
      featuredProjects: (featuredRes.data as unknown as FeaturedProject[]) || [],
      categories: (categoriesRes.data as unknown as VideoCategory[]) || [],
      videos: (videosRes.data as unknown as Video[]) || [],
      skills: (skillsRes.data as unknown as Skill[]) || [],
      documents: [],
    };
  },
  ['public-portfolio-raw'],
  { revalidate: 3600, tags: ['portfolio'] }
);

async function buildPresignedVideoUrlMap(raw: RawPortfolioRows): Promise<Map<string, string>> {
  const urlMap = new Map<string, string>();
  if (!isR2Configured()) return urlMap;

  const uniqueKeys = new Set<string>();
  for (const v of raw.videos) {
    if (v.provider === 'mp4') {
      const k = extractR2VideoObjectKey(v.video_url || '');
      if (k) uniqueKeys.add(k);
    }
  }
  for (const fp of raw.featuredProjects) {
    if (fp.video?.provider === 'mp4') {
      const k = extractR2VideoObjectKey(fp.video.video_url || '');
      if (k) uniqueKeys.add(k);
    }
  }

  await Promise.all(
    Array.from(uniqueKeys).map(async (key) => {
      try {
        const signed = await createR2PresignedStreamUrl(key, 43200, 0);
        urlMap.set(key, signed);
      } catch {
        // Fallback handled per video
      }
    })
  );

  return urlMap;
}

function resolvePortfolioForLocale(
  raw: RawPortfolioRows,
  locale: Locale,
  presignedUrlMap: Map<string, string>
): PublicPortfolioData {
  const t = getDictionary(locale);

  const videos = raw.videos.map((v) => enrichVideoForPlayback(v, locale, presignedUrlMap));
  const featuredProjects = raw.featuredProjects.map((fp, idx) => ({
    ...fp,
    custom_title:
      locale === 'ar'
        ? fp.custom_title_ar?.trim() ||
        (idx === 0 ? t.home.featured1Title : idx === 1 ? t.home.featured2Title : fp.custom_title)
        : fp.custom_title,
    custom_category:
      locale === 'ar'
        ? fp.custom_category_ar?.trim() ||
        (idx === 0
          ? t.home.featured1Category
          : idx === 1
            ? t.home.featured2Category
            : fp.custom_category)
        : fp.custom_category,
    custom_description:
      locale === 'ar'
        ? fp.custom_description_ar?.trim() || fp.custom_description
        : fp.custom_description,
    video: fp.video ? enrichVideoForPlayback(fp.video, locale, presignedUrlMap) : undefined,
  }));

  const categories = raw.categories.map((cat) => {
    if (locale !== 'ar') return cat;
    const slugKey = cat.slug as keyof typeof t.work.categories;
    return {
      ...cat,
      name: cat.name_ar?.trim() || t.work.categories[slugKey] || cat.name,
      description: cat.description_ar?.trim() || cat.description,
    };
  });

  const fallbackStats = getFallbackStats(locale);
  const statistics = raw.statistics.map((stat, idx) => ({
    ...stat,
    label:
      locale === 'ar'
        ? stat.label_ar?.trim() || fallbackStats[idx]?.label || stat.label
        : stat.label,
  }));

  const rawTestimonial = raw.testimonials[0] || null;
  const testimonial = rawTestimonial
    ? {
      ...rawTestimonial,
      quote:
        locale === 'ar'
          ? rawTestimonial.quote_ar?.trim() || t.home.testimonialQuote
          : rawTestimonial.quote,
      author_name:
        locale === 'ar'
          ? rawTestimonial.author_name_ar?.trim() || t.home.testimonialAuthor
          : rawTestimonial.author_name,
      author_title:
        locale === 'ar'
          ? rawTestimonial.author_title_ar?.trim() || t.home.testimonialRole
          : rawTestimonial.author_title,
    }
    : null;

  const rawSettings = raw.settings || getFallbackSettings('en');
  const rawSite = raw.siteSettings || getFallbackSiteSettings('en');
  const siteSettings: SiteSettings =
    locale === 'ar'
      ? {
        ...rawSite,
        site_title: rawSite.site_title_ar?.trim() || t.work.pageTitle,
        privacy_policy: rawSite.privacy_policy_ar?.trim() || t.legal.privacyDefault,
        terms_of_service: rawSite.terms_of_service_ar?.trim() || t.legal.termsDefault,
      }
      : rawSite;

  const skills = raw.skills.map((s) =>
    locale === 'ar'
      ? {
        ...s,
        name: s.name_ar?.trim() || s.name,
        category: s.category_ar?.trim() || s.category,
      }
      : s
  );

  return {
    settings: localizePortfolioSettings(rawSettings, locale),
    siteSettings,
    statistics,
    socialLinks: raw.socialLinks,
    testimonial,
    featuredProjects,
    categories,
    videos,
    skills,
    publicDocuments: raw.documents,
    source: 'supabase',
  };
}

function getFallbackPortfolio(locale: Locale): PublicPortfolioData {
  return {
    settings: getFallbackSettings(locale),
    siteSettings: getFallbackSiteSettings(locale),
    statistics: getFallbackStats(locale),
    socialLinks: FALLBACK_SOCIALS,
    testimonial: getFallbackTestimonial(locale),
    featuredProjects: getFallbackFeatured(locale),
    categories: getFallbackCategories(locale),
    videos: FALLBACK_VIDEOS,
    skills: [],
    publicDocuments: [],
    source: 'fallback',
  };
}

export async function getBilingualPortfolioData(): Promise<{
  en: PublicPortfolioData;
  ar: PublicPortfolioData;
}> {
  if (!isSupabaseConfigured()) {
    return {
      en: getFallbackPortfolio('en'),
      ar: getFallbackPortfolio('ar'),
    };
  }

  try {
    const raw = await fetchCachedRawPortfolio();
    const presignedUrlMap = await buildPresignedVideoUrlMap(raw);
    return {
      en: resolvePortfolioForLocale(raw, 'en', presignedUrlMap),
      ar: resolvePortfolioForLocale(raw, 'ar', presignedUrlMap),
    };
  } catch {
    return {
      en: getFallbackPortfolio('en'),
      ar: getFallbackPortfolio('ar'),
    };
  }
}

export async function getPublicPortfolioData(
  locale: Locale = 'en'
): Promise<PublicPortfolioData> {
  const bilingual = await getBilingualPortfolioData();
  return bilingual[locale];
}
