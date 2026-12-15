import { getBilingualPortfolioData } from '@/lib/data/portfolio';
import { HomeView } from '@/components/public/PortfolioPageViews';

export const revalidate = 3600;

export default async function HomePage() {
  const data = await getBilingualPortfolioData();
  return <HomeView data={data} />;
}
