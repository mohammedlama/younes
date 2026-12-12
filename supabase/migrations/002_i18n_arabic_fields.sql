-- ============================================================================
-- YOUNES PORTFOLIO — OPTIONAL ARABIC LOCALIZATION COLUMNS
-- ============================================================================
-- Non-destructive additive migration. Existing records remain intact and
-- fall back gracefully to English / centralized translation dictionaries
-- when Arabic fields are empty or NULL.
-- ============================================================================

ALTER TABLE public.portfolio_settings
    ADD COLUMN IF NOT EXISTS owner_name_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS hero_title_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS hero_label_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS hero_subtitle_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS biography_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS expertise_one_title_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS expertise_one_description_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS expertise_two_title_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS expertise_two_description_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS hero_primary_cta_text_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS hero_secondary_cta_text_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS narrative_eyebrow_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS narrative_title_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS narrative_description_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS narrative_cta_text_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS work_teaser_title_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS work_teaser_subtitle_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS work_teaser_cta_text_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS contact_title_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS contact_pill_ar TEXT DEFAULT '';

ALTER TABLE public.statistics
    ADD COLUMN IF NOT EXISTS label_ar TEXT DEFAULT '';

ALTER TABLE public.video_categories
    ADD COLUMN IF NOT EXISTS name_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS description_ar TEXT DEFAULT '';

ALTER TABLE public.videos
    ADD COLUMN IF NOT EXISTS name_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS description_ar TEXT DEFAULT '';

ALTER TABLE public.featured_projects
    ADD COLUMN IF NOT EXISTS custom_title_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS custom_category_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS custom_description_ar TEXT DEFAULT '';

ALTER TABLE public.skills
    ADD COLUMN IF NOT EXISTS name_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS category_ar TEXT DEFAULT '';

ALTER TABLE public.testimonials
    ADD COLUMN IF NOT EXISTS quote_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS author_name_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS author_title_ar TEXT DEFAULT '';

ALTER TABLE public.site_settings
    ADD COLUMN IF NOT EXISTS site_title_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS privacy_policy_ar TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS terms_of_service_ar TEXT DEFAULT '';
