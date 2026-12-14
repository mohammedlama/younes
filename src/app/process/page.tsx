import { getBilingualPortfolioData } from '@/lib/data/portfolio';
import { ProcessView } from '@/components/public/PortfolioPageViews';

export const dynamic = 'force-dynamic';

export default async function ProcessPage() {
  const data = await getBilingualPortfolioData();
  return <ProcessView data={data} />;
}
