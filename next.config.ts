import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.r2.dev',
      },
      {
        protocol: 'https',
        hostname: '**.cloudflarestream.com',
      },
      {
        protocol: 'https',
        hostname: 'videodelivery.net',
      },
    ],
  },
  async headers() {
    const r2Base = process.env.R2_PUBLIC_BASE_URL || '';
    const streamDomain = process.env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN
      ? `https://${process.env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN}`
      : '';

    const imgSources = [
      "'self'",
      'data:',
      'blob:',
      'https://*.r2.dev',
      'https://*.r2.cloudflarestorage.com',
      'https://*.cloudflarestream.com',
      'https://videodelivery.net',
      r2Base,
      streamDomain,
    ]
      .filter(Boolean)
      .join(' ');

    const mediaSources = [
      "'self'",
      'blob:',
      'https://*.cloudflarestream.com',
      'https://videodelivery.net',
      'https://*.r2.dev',
      'https://*.r2.cloudflarestorage.com',
      r2Base,
      streamDomain,
    ]
      .filter(Boolean)
      .join(' ');

    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'X-Permitted-Cross-Domain-Policies',
            value: 'none',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "object-src 'none'",
              "frame-ancestors 'none'",
              "form-action 'self'",
              `img-src ${imgSources}`,
              `media-src ${mediaSources}`,
              "font-src 'self' https://fonts.gstatic.com data:",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://www.gstatic.com",
              `connect-src 'self' https://challenges.cloudflare.com https://*.supabase.co https://*.cloudflarestream.com https://videodelivery.net https://upload.videodelivery.net https://*.r2.cloudflarestorage.com ${r2Base} ${streamDomain}`.trim(),
              "frame-src 'self' https://challenges.cloudflare.com https://www.youtube.com https://player.vimeo.com https://*.cloudflarestream.com https://iframe.videodelivery.net",
              "worker-src 'self' blob:",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
