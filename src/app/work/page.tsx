import type { Metadata } from 'next';
import { getDictionary } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/i18n/server';
import { getBilingualPortfolioData } from '@/lib/data/portfolio';
import { WorkView } from '@/components/public/PortfolioPageViews';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const dict = getDictionary(locale);
  return {
    title: dict.work.pageTitle,
    description: dict.work.intro,
  };
}

export default async function WorkPage() {
  const data = await getBilingualPortfolioData();
  return <WorkView data={data} />;
}
