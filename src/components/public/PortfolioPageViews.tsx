'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import type { PublicPortfolioData } from '@/lib/data/portfolio';
import { FilmStripDefs } from '@/components/layout/FilmStripDefs';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CameraBackground } from '@/components/hero/CameraBackground';
import { HeroSection } from '@/components/hero/HeroSection';
import { StatisticsBand } from '@/components/statistics/StatisticsBand';
import { FeaturedProjectsSection } from '@/components/featured-projects/FeaturedProjectsSection';
import { ContactForm } from '@/components/contact/ContactForm';
import { ReelVideoPlayer } from '@/components/video-player/ReelVideoPlayer';

export interface BilingualPortfolioData {
  en: PublicPortfolioData;
  ar: PublicPortfolioData;
}

export function HomeView({ data }: { data: BilingualPortfolioData }) {
  const { locale, dict } = useLanguage();
  const current = data[locale];
  const { settings, siteSettings, statistics, socialLinks, testimonial, featuredProjects } = current;

  const linkedinUrl =
    socialLinks.find((s) => s.platform.toLowerCase().includes('linkedin'))?.url ||
    'https://linkedin.com/in/younes-mammeri-8a32aa353';
  const youtubeUrl = socialLinks.find((s) => s.platform.toLowerCase().includes('youtube'))?.url;
  const instagramUrl = socialLinks.find((s) => s.platform.toLowerCase().includes('instagram'))?.url;
  const narrativeLines = (settings.narrative_title || dict.home.narrativeTitle).split('\n');
  const arrow = locale === 'ar' ? '←' : '→';
  const narrativeCtaHref = /^(\/|#|https?:\/\/)/i.test(settings.narrative_cta_href || '')
    ? settings.narrative_cta_href
    : '/work';

  return (
    <>
      <CameraBackground enable3D />
      <FilmStripDefs />
      <Navbar ownerName={settings.owner_name} />

      <div className="mobile-scrim" />

      <HeroSection settings={settings} locale={locale} />

      <StatisticsBand statistics={statistics} />

      <div className="info-bar">
        <div className="social-links">
          <a href={linkedinUrl} target="_blank" rel="noopener noreferrer">
            &bull; {dict.home.linkedin}
          </a>
          {settings.phone ? (
            <a href={`tel:${settings.phone.replace(/\s+/g, '')}`} dir="ltr">
              &bull; {settings.phone}
            </a>
          ) : null}
          {youtubeUrl && youtubeUrl !== '#' ? (
            <a href={youtubeUrl} target="_blank" rel="noopener noreferrer">
              &bull; {dict.home.youtube}
            </a>
          ) : null}
          {instagramUrl && instagramUrl !== '#' ? (
            <a href={instagramUrl} target="_blank" rel="noopener noreferrer">
              &bull; {dict.home.instagram}
            </a>
          ) : null}
        </div>
        <div className="email-link" dir="ltr">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
            <polyline points="22,6 12,13 2,6" />
          </svg>
          {settings.contact_email}
        </div>
      </div>

      <section className="narrative" id="about">
        <div className="narrative-container fade-up">
          <div className="narrative-left">
            <span className="section-eyebrow">{settings.narrative_eyebrow}</span>
            <h2 className="section-title">
              {narrativeLines.map((line, i) => (
                <span key={i}>
                  {line}
                  {i < narrativeLines.length - 1 ? (
                    <>
                      {' '}
                      <br />
                    </>
                  ) : null}
                </span>
              ))}
            </h2>
          </div>
          <div className="narrative-right">
            <p>{settings.narrative_description}</p>
            <Link href={narrativeCtaHref || '/work'} className="btn btn-dark">
              {settings.narrative_cta_text || dict.home.narrativeCta} {arrow}
            </Link>
          </div>
        </div>
      </section>

      <FeaturedProjectsSection settings={settings} projects={featuredProjects} />

      <section className="bottom-sections" id="process">
        {testimonial ? (
          <div className="testimonial-block fade-up">
            <p className="quote">{testimonial.quote}</p>
            <div className="author">
              <div
                className="avatar"
                style={{
                  backgroundImage: `url('${testimonial.avatar_url || '/assets/younes_professional.png'}')`,
                }}
              />
              <div className="author-info">
                <span className="name">{testimonial.author_name}</span>
                <span className="role">{testimonial.author_title}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="testimonial-block fade-up" />
        )}

        <ContactForm title={settings.contact_title} pill={settings.contact_pill} />
      </section>

      <Footer
        ownerName={settings.owner_name}
        footerYear={siteSettings.footer_year}
        socialLinks={socialLinks}
      />
    </>
  );
}

export function WorkView({ data }: { data: BilingualPortfolioData }) {
  const { locale, dict } = useLanguage();
  const current = data[locale];
  const { settings, siteSettings, socialLinks, categories, videos } = current;

  const grouped = categories
    .map((category) => ({
      category,
      videos: videos.filter((video) => video.category_id === category.id),
    }))
    .filter((group) => group.videos.length > 0);

  const titleLines = dict.work.title.split('\n');

  return (
    <>
      <CameraBackground enable3D={false} />
      <FilmStripDefs />
      <Navbar ownerName={settings.owner_name} />

      <div className="mobile-scrim" />

      <section className="reels full-page work-reels" id="work">
        <svg
          className="film-strip film-strip-reels parallax-strip"
          data-speed="0.1"
          viewBox="0 0 100 800"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect width="100" height="800" fill="url(#film-pattern-negative)" />
        </svg>

        <div className="reels-header fade-up">
          <h2 className="section-title center">
            {titleLines.map((line, i) => (
              <span key={i}>
                {line}
                {i < titleLines.length - 1 ? (
                  <>
                    {' '}
                    <br />
                  </>
                ) : null}
              </span>
            ))}
          </h2>
          <p className="reels-intro">{dict.work.intro}</p>
        </div>

        <div className="reel-groups">
          {grouped.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '60px 0' }}>{dict.work.empty}</p>
          ) : (
            grouped.map(({ category, videos: categoryVideos }, index) => (
              <section
                key={category.id}
                className={`reel-group fade-up${index > 0 ? ` delay-${Math.min(index, 4)}` : ''}`}
              >
                <div className="reel-group-header">
                  <h3>{category.name}</h3>
                  <span>
                    {category.description && !/^v\d+/i.test(category.description.trim())
                      ? category.description
                      : dict.work.reelsCount.replace('{count}', String(categoryVideos.length))}
                  </span>
                </div>
                <div className="reel-row">
                  {categoryVideos.map((video) => (
                    <ReelVideoPlayer key={video.id} video={video} />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </section>

      <Footer
        ownerName={settings.owner_name}
        footerYear={siteSettings.footer_year}
        socialLinks={socialLinks}
      />
    </>
  );
}

export function AboutView({ data }: { data: BilingualPortfolioData }) {
  const { locale, dict } = useLanguage();
  const current = data[locale];
  const { settings, siteSettings, socialLinks, skills } = current;
  const narrativeLines = (settings.narrative_title || dict.home.narrativeTitle).split('\n');
  const arrow = locale === 'ar' ? '←' : '→';

  return (
    <>
      <CameraBackground enable3D={false} />
      <FilmStripDefs />
      <Navbar ownerName={settings.owner_name} />

      <section className="narrative" style={{ paddingTop: '160px' }}>
        <div className="narrative-container fade-up visible">
          <div className="narrative-left">
            <span className="section-eyebrow">{settings.narrative_eyebrow || dict.about.eyebrow}</span>
            <h1 className="section-title">
              {narrativeLines.map((line, i) => (
                <span key={i}>
                  {line}
                  {i < narrativeLines.length - 1 ? (
                    <>
                      {' '}
                      <br />
                    </>
                  ) : null}
                </span>
              ))}
            </h1>
          </div>
          <div className="narrative-right">
            <p>{settings.biography}</p>
            <p>{settings.narrative_description}</p>
            <Link href="/work" className="btn btn-dark">
              {settings.narrative_cta_text || dict.home.narrativeCta} {arrow}
            </Link>
          </div>
        </div>

        {skills.length > 0 ? (
          <div style={{ marginTop: '80px' }}>
            <span className="section-eyebrow">{dict.about.skillsEyebrow}</span>
            <h2 className="section-title" style={{ fontSize: '2.5rem', marginBottom: '32px' }}>
              {dict.about.skillsTitle}
            </h2>
            <div className="reel-row">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  style={{
                    background: 'var(--white)',
                    padding: '24px',
                    borderRadius: '16px',
                  }}
                >
                  <div className="eyebrow-text">{skill.category}</div>
                  <h3 style={{ marginTop: '8px', fontSize: '1.1rem' }}>{skill.name}</h3>
                  {skill.proficiency !== null ? (
                    <p style={{ marginTop: '8px', fontSize: '0.85rem' }}>
                      {dict.about.proficiency}: {skill.proficiency}%
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <Footer
        ownerName={settings.owner_name}
        footerYear={siteSettings.footer_year}
        socialLinks={socialLinks}
      />
    </>
  );
}

export function ProcessView({ data }: { data: BilingualPortfolioData }) {
  const { locale, dict } = useLanguage();
  const current = data[locale];
  const { settings, siteSettings, socialLinks, testimonial } = current;
  const arrow = locale === 'ar' ? '←' : '→';

  return (
    <>
      <CameraBackground enable3D={false} />
      <FilmStripDefs />
      <Navbar ownerName={settings.owner_name} />

      <section className="narrative" style={{ paddingTop: '160px' }}>
        <span className="section-eyebrow">{dict.process.eyebrow}</span>
        <h1 className="section-title" style={{ marginBottom: '48px' }}>
          {dict.process.title}
        </h1>
        <div
          className="hero-features"
          style={{ borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '40px' }}
        >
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
        <div style={{ marginTop: '40px' }}>
          <Link href="/work" className="btn btn-dark">
            {dict.process.cta} {arrow}
          </Link>
        </div>
      </section>

      <section className="bottom-sections">
        {testimonial ? (
          <div className="testimonial-block fade-up visible">
            <p className="quote">{testimonial.quote}</p>
            <div className="author">
              <div
                className="avatar"
                style={{
                  backgroundImage: `url('${testimonial.avatar_url || '/assets/younes_professional.png'}')`,
                }}
              />
              <div className="author-info">
                <span className="name">{testimonial.author_name}</span>
                <span className="role">{testimonial.author_title}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="testimonial-block fade-up visible" />
        )}
        <ContactForm title={settings.contact_title} pill={settings.contact_pill} />
      </section>

      <Footer
        ownerName={settings.owner_name}
        footerYear={siteSettings.footer_year}
        socialLinks={socialLinks}
      />
    </>
  );
}

export function LegalView({
  data,
  type,
}: {
  data: BilingualPortfolioData;
  type: 'privacy' | 'terms';
}) {
  const { locale, dict } = useLanguage();
  const current = data[locale];
  const { settings, siteSettings, socialLinks } = current;

  return (
    <>
      <Navbar ownerName={settings.owner_name} />
      <main className="legal-page">
        <h1>{type === 'privacy' ? dict.legal.privacyTitle : dict.legal.termsTitle}</h1>
        <div className="legal-body">
          {type === 'privacy' ? siteSettings.privacy_policy : siteSettings.terms_of_service}
        </div>
      </main>
      <Footer
        ownerName={settings.owner_name}
        footerYear={siteSettings.footer_year}
        socialLinks={socialLinks}
      />
    </>
  );
}
