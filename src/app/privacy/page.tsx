import { getBilingualPortfolioData } from '@/lib/data/portfolio';
import { LegalView } from '@/components/public/PortfolioPageViews';

export const revalidate = 3600;

export default async function PrivacyPage() {
  const data = await getBilingualPortfolioData();
  return <LegalView data={data} type="privacy" />;
}
