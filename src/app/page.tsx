import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/i18n/server';
import { getPublicPortfolioData } from '@/lib/data/portfolio';
import { FilmStripDefs } from '@/components/layout/FilmStripDefs';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CameraBackground } from '@/components/hero/CameraBackground';
import { HeroSection } from '@/components/hero/HeroSection';
import { StatisticsBand } from '@/components/statistics/StatisticsBand';
import { FeaturedProjectsSection } from '@/components/featured-projects/FeaturedProjectsSection';
import { ContactForm } from '@/components/contact/ContactForm';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const locale = await getRequestLocale();
  const dict = getDictionary(locale);
  const data = await getPublicPortfolioData(locale);
  const { settings, siteSettings, statistics, socialLinks, testimonial, featuredProjects } = data;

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
