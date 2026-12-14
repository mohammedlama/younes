import Link from 'next/link';
import { getDictionary, type Locale } from '@/lib/i18n';
import type { PortfolioSettings } from '@/types/database';

interface HeroSectionProps {
  settings: PortfolioSettings;
  locale?: Locale;
}

function renderBiography(bio: string, highlightPhrase: string) {
  const index = bio.toLowerCase().indexOf(highlightPhrase.toLowerCase());
  if (index === -1) {
    return bio;
  }
  const before = bio.slice(0, index);
  const match = bio.slice(index, index + highlightPhrase.length);
  const after = bio.slice(index + highlightPhrase.length);
  return (
    <>
      {before}
      <span className="highlight">{match}</span>
      {after}
    </>
  );
}

function resolveSafeHref(rawHref: string | undefined, fallback = '#studio'): string {
  const trimmed = (rawHref || '').trim();
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:')
  ) {
    return trimmed;
  }
  return fallback;
}

export function HeroSection({ settings, locale = 'en' }: HeroSectionProps) {
  const dict = getDictionary(locale);
  const titleLines = settings.hero_title.split('\n');
  const cvHref = settings.cv_object_key ? '/api/public/cv' : '#studio';
  const primaryCtaHref = resolveSafeHref(settings.hero_primary_cta_href, '#studio');

  return (
    <section className="hero" id="home">
      <svg
        className="film-strip film-strip-top-left parallax-strip"
        data-speed="0.15"
        viewBox="0 0 100 400"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect width="100" height="400" fill="url(#film-pattern)" />
      </svg>
      <svg
        className="film-strip film-strip-bottom-right parallax-strip"
        data-speed="-0.1"
        viewBox="0 0 100 400"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect width="100" height="400" fill="url(#film-pattern)" />
      </svg>

      <div className="hero-container">
        <div className="hero-content">
          <div className="hero-eyebrow fade-up">
            <div className="play-circle-small">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>
            <div className="eyebrow-text">
              <span className="label">{settings.hero_label}</span>
              {settings.hero_subtitle ? (
                <span className="value">{settings.hero_subtitle}</span>
              ) : null}
            </div>
          </div>

          <h1 className="hero-title fade-up delay-1">
            {titleLines.map((line, idx) => (
              <span key={idx}>
                {line}
                {idx < titleLines.length - 1 ? (
                  <>
                    {' '}
                    <br />
                  </>
                ) : null}
              </span>
            ))}
            <span className="title-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
                <line x1="7" y1="2" x2="7" y2="22" />
                <line x1="17" y1="2" x2="17" y2="22" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <line x1="2" y1="7" x2="7" y2="7" />
                <line x1="2" y1="17" x2="7" y2="17" />
                <line x1="17" y1="17" x2="22" y2="17" />
                <line x1="17" y1="7" x2="22" y2="7" />
              </svg>
            </span>
          </h1>

          <p className="hero-desc fade-up delay-2">
            {renderBiography(settings.biography, dict.home.highlightPhrase)}
          </p>

          <div className="hero-features fade-up delay-3">
            <div className="feature-col">
              <div className="feature-title">
                <span className="dot" /> {settings.expertise_one_title}
              </div>
              <p>{settings.expertise_one_description}</p>
            </div>
            <div className="feature-col">
              <div className="feature-title">
                <span className="dot" /> {settings.expertise_two_title}
              </div>
              <p>{settings.expertise_two_description}</p>
            </div>
          </div>

          <div className="hero-ctas fade-up delay-4">
            <Link href={primaryCtaHref} className="btn btn-primary">
              {settings.hero_primary_cta_text || dict.home.primaryCta}
            </Link>
            <a
              href={cvHref}
              className="btn btn-primary"
              target={settings.cv_object_key ? '_blank' : undefined}
              rel={settings.cv_object_key ? 'noopener noreferrer' : undefined}
            >
              {settings.hero_secondary_cta_text || dict.home.secondaryCta}
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </a>
          </div>
        </div>

        <div className="hero-visual fade-in delay-2">
          <img
            src="/assets/brush_stroke.png"
            alt=""
            aria-hidden="true"
            className="brush-stroke"
          />
          <img
            src={settings.portrait_url || '/assets/hero_portrait.png'}
            alt={dict.accessibility.portraitAlt}
            className="portrait"
          />

          <div className="badge badge-1 parallax" data-speed="0.05">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="9" y1="21" x2="9" y2="9" />
            </svg>
          </div>
          <div className="badge badge-2 parallax" data-speed="-0.04">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </div>
          <div className="badge badge-3 parallax" data-speed="0.06">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <line x1="20" y1="4" x2="8.12" y2="15.88" />
              <line x1="14.47" y1="14.48" x2="20" y2="20" />
              <line x1="8.12" y1="8.12" x2="12" y2="12" />
            </svg>
          </div>
          <div className="badge badge-4 parallax" data-speed="-0.03">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
              <line x1="7" y1="2" x2="7" y2="22" />
              <line x1="17" y1="2" x2="17" y2="22" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <line x1="2" y1="7" x2="7" y2="7" />
              <line x1="2" y1="17" x2="7" y2="17" />
              <line x1="17" y1="17" x2="22" y2="17" />
              <line x1="17" y1="7" x2="22" y2="7" />
            </svg>
          </div>
          <div className="badge badge-pr parallax" data-speed="0.07">
            Pr
          </div>
          <div className="badge badge-ae parallax" data-speed="-0.05">
            Ae
          </div>

          <div className="studio-badge parallax" data-speed="0.02">
            <div className="red-dot" />
            <div className="studio-text">
              <span className="st-title">{dict.common.studioTitle}</span>
              <span className="st-desc">{dict.common.studioActive}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
