import { getBilingualPortfolioData } from '@/lib/data/portfolio';
import { ProcessView } from '@/components/public/PortfolioPageViews';

export const revalidate = 300;

export default async function ProcessPage() {
  const data = await getBilingualPortfolioData();
  return <ProcessView data={data} />;
}
