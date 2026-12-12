-- ============================================================================
-- YOUNES PORTFOLIO — INITIAL POSTGRESQL SCHEMA (SUPABASE)
-- ============================================================================
-- EXPLICIT ARCHITECTURE REQUIREMENT:
--   NO ROW LEVEL SECURITY (RLS) POLICIES.
--   RLS is NOT enabled on any table in this schema.
--   Instead, direct privileges for `anon` and `authenticated` roles are
--   revoked on all public tables, and all reads/writes go through Next.js
--   Server Components / Route Handlers using `SUPABASE_SECRET_KEY`.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper trigger function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ============================================================================
-- TABLE 1: profiles
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'suspended')),
    role TEXT NOT NULL DEFAULT 'user'
        CHECK (role IN ('admin', 'editor', 'user')),
    bio TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '/assets/younes_professional.png',
    location TEXT NOT NULL DEFAULT '',
    professional_title TEXT NOT NULL DEFAULT 'Motion Graphics Designer & Video Editor',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role_status ON public.profiles(role, status);

CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- TABLE 2: portfolio_settings (singleton)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.portfolio_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_name TEXT NOT NULL DEFAULT 'YOUNES.',
    logo_url TEXT NOT NULL DEFAULT '',
    hero_title TEXT NOT NULL DEFAULT E'VIDEO\nEDITOR',
    hero_label TEXT NOT NULL DEFAULT 'MOTION GRAPHICS DESIGNER',
    hero_subtitle TEXT NOT NULL DEFAULT '',
    biography TEXT NOT NULL DEFAULT 'I am a Creative Video Editor & Motion Graphics Designer with two years of experience. I collaborate with multiple clients to bring a wide range of stories to life, where my creativity meets precision.',
    expertise_one_title TEXT NOT NULL DEFAULT 'STORY DRIVEN EDITS',
    expertise_one_description TEXT NOT NULL DEFAULT 'Supporting story telling with clean pacing, emotion, and a cinematic rhythm that keeps every scene moving.',
    expertise_two_title TEXT NOT NULL DEFAULT 'MOTION GRAPHICS',
    expertise_two_description TEXT NOT NULL DEFAULT 'Professional motion graphics, polished visuals, and VFX touches that elevate the final video.',
    portrait_url TEXT NOT NULL DEFAULT '/assets/hero_portrait.png',
    cv_object_key TEXT NOT NULL DEFAULT '',
    hero_primary_cta_text TEXT NOT NULL DEFAULT 'Initiate Project',
    hero_primary_cta_href TEXT NOT NULL DEFAULT '#studio',
    hero_secondary_cta_text TEXT NOT NULL DEFAULT 'CV',
    narrative_eyebrow TEXT NOT NULL DEFAULT 'EXPERTISE & MAGIC',
    narrative_title TEXT NOT NULL DEFAULT E'NARRATIVE\nPRECISION',
    narrative_description TEXT NOT NULL DEFAULT 'Editing is where the story truly begins. I specialize in finding the soul of a project within the raw footage, crafting experiences that resonate long after the screen goes black.',
    narrative_cta_text TEXT NOT NULL DEFAULT 'EXPLORE FULL SHOWREEL',
    narrative_cta_href TEXT NOT NULL DEFAULT '/work',
    work_teaser_title TEXT NOT NULL DEFAULT E'TAKE A LOOK AT\nMY WORK',
    work_teaser_subtitle TEXT NOT NULL DEFAULT 'A curated selection of edits, motion pieces, and campaigns I''ve brought to life.',
    work_teaser_cta_text TEXT NOT NULL DEFAULT 'Explore Full Showreel',
    contact_title TEXT NOT NULL DEFAULT 'START A Dialogue',
    contact_pill TEXT NOT NULL DEFAULT 'Today',
    contact_email TEXT NOT NULL DEFAULT 'YOUNESMMR10@GMAIL.COM',
    phone TEXT NOT NULL DEFAULT '+213 6 57 60 15 52',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_portfolio_settings_updated_at
    BEFORE UPDATE ON public.portfolio_settings
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- TABLE 3: statistics
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.statistics (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    value TEXT NOT NULL,
    label TEXT NOT NULL,
    prefix TEXT NOT NULL DEFAULT '',
    suffix TEXT NOT NULL DEFAULT '',
    icon_name TEXT NOT NULL DEFAULT 'award',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_displayed BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_statistics_displayed_order ON public.statistics(is_displayed, sort_order);

CREATE TRIGGER trg_statistics_updated_at
    BEFORE UPDATE ON public.statistics
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- TABLE 4: video_categories
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.video_categories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_displayed BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_video_categories_displayed_order ON public.video_categories(is_displayed, sort_order);

-- ============================================================================
-- TABLE 5: videos
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.videos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES public.video_categories(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    provider TEXT NOT NULL DEFAULT 'cloudflare_stream'
        CHECK (provider IN ('cloudflare_stream', 'youtube', 'vimeo', 'mp4')),
    video_url TEXT NOT NULL DEFAULT '',
    stream_uid TEXT NOT NULL DEFAULT '',
    thumbnail_object_key TEXT NOT NULL DEFAULT '',
    thumbnail_url TEXT NOT NULL DEFAULT '',
    aspect_ratio TEXT NOT NULL DEFAULT '9:16',
    technology TEXT[] NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'ready'
        CHECK (status IN ('uploading', 'processing', 'ready', 'failed')),
    is_displayed BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_videos_category_order ON public.videos(category_id, is_displayed, status, sort_order);
CREATE INDEX IF NOT EXISTS idx_videos_stream_uid ON public.videos(stream_uid) WHERE stream_uid <> '';

CREATE TRIGGER trg_videos_updated_at
    BEFORE UPDATE ON public.videos
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- TABLE 6: featured_projects
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.featured_projects (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    video_id BIGINT NOT NULL UNIQUE REFERENCES public.videos(id) ON DELETE CASCADE,
    custom_title TEXT NOT NULL DEFAULT '',
    custom_category TEXT NOT NULL DEFAULT '',
    custom_description TEXT NOT NULL DEFAULT '',
    custom_thumbnail_url TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_displayed BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_featured_projects_order ON public.featured_projects(is_displayed, sort_order);

-- ============================================================================
-- TABLE 7: skills
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.skills (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    proficiency INTEGER CHECK (proficiency IS NULL OR (proficiency >= 0 AND proficiency <= 100)),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_displayed BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skills_order ON public.skills(is_displayed, sort_order);

-- ============================================================================
-- TABLE 8: documents
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.documents (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    document_type TEXT NOT NULL
        CHECK (document_type IN ('cv', 'certificate', 'diploma', 'other')),
    object_key TEXT NOT NULL,
    is_displayed BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_type ON public.documents(document_type, is_displayed);

-- ============================================================================
-- TABLE 9: social_links
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.social_links (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    platform TEXT NOT NULL,
    url TEXT NOT NULL,
    is_displayed BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_social_links_order ON public.social_links(is_displayed, sort_order);

-- ============================================================================
-- TABLE 10: testimonials
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.testimonials (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    quote TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_title TEXT NOT NULL,
    avatar_url TEXT NOT NULL DEFAULT '/assets/younes_professional.png',
    is_displayed BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_testimonials_order ON public.testimonials(is_displayed, sort_order);

-- ============================================================================
-- TABLE 11: site_settings (singleton)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    site_title TEXT NOT NULL DEFAULT 'MAMMERI Younes | Motion Graphics Designer & Video Editor',
    footer_year TEXT NOT NULL DEFAULT '2026',
    privacy_policy TEXT NOT NULL DEFAULT 'Privacy Policy content can be managed from the Admin Settings dashboard.',
    terms_of_service TEXT NOT NULL DEFAULT 'Terms of Service content can be managed from the Admin Settings dashboard.',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_site_settings_updated_at
    BEFORE UPDATE ON public.site_settings
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- EXPLICIT NO-RLS PRIVILEGE HARDENING
-- ============================================================================
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- ============================================================================
-- SEED DATA (Matches Reference Website)
-- ============================================================================
INSERT INTO public.portfolio_settings (owner_name)
SELECT 'YOUNES.'
WHERE NOT EXISTS (SELECT 1 FROM public.portfolio_settings);

INSERT INTO public.site_settings (site_title, footer_year)
SELECT 'MAMMERI Younes | Motion Graphics Designer & Video Editor', '2026'
WHERE NOT EXISTS (SELECT 1 FROM public.site_settings);

INSERT INTO public.statistics (value, label, prefix, suffix, icon_name, sort_order, is_displayed)
SELECT * FROM (
    VALUES
        ('50K', E'MINUTES OF\nCONTENT EDITED', '', '+', 'award', 1, TRUE),
        ('98', E'DIRECTOR\nSATISFACTION', '', '%', 'users', 2, TRUE),
        ('200', E'COMMERCIALS\nDELIVERED', '', '+', 'film', 3, TRUE),
        ('30M', E'VIEWS GENERATED\nFOR CLIENTS', '', '+', 'globe', 4, TRUE)
) AS v(value, label, prefix, suffix, icon_name, sort_order, is_displayed)
WHERE NOT EXISTS (SELECT 1 FROM public.statistics);

INSERT INTO public.video_categories (name, slug, description, sort_order, is_displayed)
VALUES
    ('Freelancing', 'freelancing', 'v21, v22, v23', 1, TRUE),
    ('Business', 'business', 'v11 (2), v12, v13', 2, TRUE),
    ('Learning', 'learning', 'v31, v32, v33', 3, TRUE),
    ('High School Education', 'high-school-education', 'v1, v2, v3', 4, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.social_links (platform, url, is_displayed, sort_order)
SELECT * FROM (
    VALUES
        ('LINKEDIN', 'https://linkedin.com/in/younes-mammeri-8a32aa353', TRUE, 1),
        ('YOUTUBE', 'https://youtube.com', TRUE, 2),
        ('INSTAGRAM', 'https://www.instagram.com/nex_edits12/', TRUE, 3)
) AS v(platform, url, is_displayed, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.social_links);

INSERT INTO public.testimonials (quote, author_name, author_title, avatar_url, is_displayed, sort_order)
SELECT
    '"I have an incredible eye for narrative rhythm. I don''t just edit video; I breathe life into the story."',
    'YOUNES MAMMERI',
    'DIRECTOR & EDITOR',
    '/assets/younes_professional.png',
    TRUE,
    1
WHERE NOT EXISTS (SELECT 1 FROM public.testimonials);

-- Seed initial videos pointing to Cloudflare R2 public bucket (videos/)
DO $$
DECLARE
    cat_freelancing BIGINT;
    cat_business BIGINT;
    cat_learning BIGINT;
    cat_education BIGINT;
    vid_v21 BIGINT;
    vid_tea BIGINT;
BEGIN
    SELECT id INTO cat_freelancing FROM public.video_categories WHERE slug = 'freelancing';
    SELECT id INTO cat_business FROM public.video_categories WHERE slug = 'business';
    SELECT id INTO cat_learning FROM public.video_categories WHERE slug = 'learning';
    SELECT id INTO cat_education FROM public.video_categories WHERE slug = 'high-school-education';

    IF NOT EXISTS (SELECT 1 FROM public.videos) THEN
        INSERT INTO public.videos (category_id, name, description, provider, video_url, aspect_ratio, technology, status, is_displayed, sort_order)
        VALUES
            (cat_freelancing, 'v21.mp4', 'Editing is an art and editors are artists.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v21.mp4', '9:16', ARRAY['Premiere Pro', 'After Effects'], 'ready', TRUE, 1)
        RETURNING id INTO vid_v21;

        INSERT INTO public.videos (category_id, name, description, provider, video_url, aspect_ratio, technology, status, is_displayed, sort_order)
        VALUES
            (cat_freelancing, 'v22.mp4', 'Freelancing vertical reel edit.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v22.mp4', '9:16', ARRAY['Premiere Pro'], 'ready', TRUE, 2),
            (cat_freelancing, 'V23.mp4', 'Freelancing vertical reel edit.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/V23.mp4', '9:16', ARRAY['Premiere Pro'], 'ready', TRUE, 3),
            (cat_business, 'v11 (2).mp4', 'Business vertical reel edit.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v11%20(2).mp4', '9:16', ARRAY['Premiere Pro'], 'ready', TRUE, 1),
            (cat_business, 'v12.mp4', 'Business vertical reel edit.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v12.mp4', '9:16', ARRAY['Premiere Pro'], 'ready', TRUE, 2),
            (cat_business, 'v13.mp4', 'Business vertical reel edit.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v13.mp4', '9:16', ARRAY['Premiere Pro'], 'ready', TRUE, 3),
            (cat_learning, 'v31.mp4', 'Learning vertical reel edit.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v31.mp4', '9:16', ARRAY['After Effects'], 'ready', TRUE, 1),
            (cat_learning, 'v32.mp4', 'Learning vertical reel edit.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v32.mp4', '9:16', ARRAY['After Effects'], 'ready', TRUE, 2),
            (cat_learning, 'v33.mp4', 'Learning vertical reel edit.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v33.mp4', '9:16', ARRAY['After Effects'], 'ready', TRUE, 3),
            (cat_education, 'v1.mp4', 'High school education reel.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v1.mp4', '9:16', ARRAY['Premiere Pro'], 'ready', TRUE, 1),
            (cat_education, 'v2.mp4', 'High school education reel.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v2.mp4', '9:16', ARRAY['Premiere Pro'], 'ready', TRUE, 2),
            (cat_education, 'v3.mp4', 'High school education reel.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v3.mp4', '9:16', ARRAY['Premiere Pro'], 'ready', TRUE, 3);

        INSERT INTO public.videos (category_id, name, description, provider, video_url, aspect_ratio, technology, status, is_displayed, sort_order)
        VALUES
            (cat_learning, 'tea-story.mp4', 'Exploring the timeless story of tea in a minimal edit.', 'mp4', 'https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/tea-story.mp4', '9:16', ARRAY['After Effects', 'Motion Graphics'], 'ready', FALSE, 4)
        RETURNING id INTO vid_tea;

        INSERT INTO public.featured_projects (video_id, custom_title, custom_category, custom_description, sort_order, is_displayed)
        VALUES
            (vid_v21, 'Editing is an art and editors are artists.', 'VIDEO EDITING', 'Featured video editing reel.', 1, TRUE),
            (vid_tea, 'Exploring the timeless story of tea in a minimal edit.', 'MOTION GRAPHICS', 'Featured motion graphics piece.', 2, TRUE);
    END IF;
END $$;
