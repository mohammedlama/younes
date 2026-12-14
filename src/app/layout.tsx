import type { Metadata, Viewport } from 'next';
import { Inter, IBM_Plex_Sans_Arabic } from 'next/font/google';
import { getDirection } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/i18n/server';
import { LanguageProvider } from '@/components/i18n/LanguageProvider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '700', '800', '900'],
  variable: '--font-inter',
  display: 'swap',
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://www.younesmammeri.cv'),
  title: {
    default: 'MAMMERI Younes | Motion Graphics Designer & Video Editor',
    template: '%s | MAMMERI Younes',
  },
  description:
    "Hi, I'm MAMMERI Younes. I'm a Motion Graphics Designer and Video Editor specializing in engaging visuals and storytelling where creativity meets precision.",
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    siteName: 'YOUNES. Portfolio',
    url: 'https://www.younesmammeri.cv',
    title: 'MAMMERI Younes | Motion Graphics Designer & Video Editor',
    description:
      'Creative Video Editor & Motion Graphics Designer crafting story-driven edits and high-impact vertical reels.',
    images: [{ url: '/assets/hero_portrait.png', alt: 'MAMMERI Younes' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MAMMERI Younes | Motion Graphics Designer & Video Editor',
    description:
      'Creative Video Editor & Motion Graphics Designer crafting story-driven edits and high-impact vertical reels.',
    images: ['/assets/hero_portrait.png'],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getRequestLocale();
  const dir = getDirection(locale);

  return (
    <html lang={locale} dir={dir} className={`${inter.variable} ${ibmPlexArabic.variable}`}>
      <body>
        <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
