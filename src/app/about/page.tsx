import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/i18n/server';
import { getPublicPortfolioData } from '@/lib/data/portfolio';
import { FilmStripDefs } from '@/components/layout/FilmStripDefs';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CameraBackground } from '@/components/hero/CameraBackground';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const locale = await getRequestLocale();
  const dict = getDictionary(locale);
  const data = await getPublicPortfolioData(locale);
  const { settings, siteSettings, socialLinks, skills } = data;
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
                  {i < narrativeLines.length - 1 ? <br /> : null}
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
