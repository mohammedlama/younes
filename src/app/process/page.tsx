import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/i18n/server';
import { getPublicPortfolioData } from '@/lib/data/portfolio';
import { FilmStripDefs } from '@/components/layout/FilmStripDefs';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CameraBackground } from '@/components/hero/CameraBackground';
import { ContactForm } from '@/components/contact/ContactForm';

export const dynamic = 'force-dynamic';

export default async function ProcessPage() {
  const locale = await getRequestLocale();
  const dict = getDictionary(locale);
  const data = await getPublicPortfolioData(locale);
  const { settings, siteSettings, socialLinks, testimonial } = data;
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
