import { getDictionary } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/i18n/server';
import { getPublicPortfolioData } from '@/lib/data/portfolio';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export const dynamic = 'force-dynamic';

export default async function TermsPage() {
  const locale = await getRequestLocale();
  const dict = getDictionary(locale);
  const data = await getPublicPortfolioData(locale);
  const { settings, siteSettings, socialLinks } = data;

  return (
    <>
      <Navbar ownerName={settings.owner_name} />
      <main className="legal-page">
        <h1>{dict.legal.termsTitle}</h1>
        <div className="legal-body">{siteSettings.terms_of_service}</div>
      </main>
      <Footer
        ownerName={settings.owner_name}
        footerYear={siteSettings.footer_year}
        socialLinks={socialLinks}
      />
    </>
  );
}
