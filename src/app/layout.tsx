import type { Metadata } from 'next';
import { getDirection } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/i18n/server';
import { LanguageProvider } from '@/components/i18n/LanguageProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'MAMMERI Younes | Motion Graphics Designer & Video Editor',
  description:
    "Hi, I'm MAMMERI Younes. I'm a Motion Graphics Designer and Video Editor specializing in engaging visuals and storytelling where creativity meets precision.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getRequestLocale();
  const dir = getDirection(locale);

  return (
    <html lang={locale} dir={dir}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@300;400;500;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
