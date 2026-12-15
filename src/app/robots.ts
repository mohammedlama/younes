import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/about', '/process', '/work', '/privacy', '/terms'],
        disallow: ['/admin', '/admin/', '/api/'],
      },
    ],
    sitemap: 'https://www.younesmammeri.cv/sitemap.xml',
  };
}
