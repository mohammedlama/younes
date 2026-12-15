import { getBilingualPortfolioData } from '@/lib/data/portfolio';
import { AboutView } from '@/components/public/PortfolioPageViews';

export const revalidate = 3600;

export default async function AboutPage() {
  const data = await getBilingualPortfolioData();
  return <AboutView data={data} />;
}
