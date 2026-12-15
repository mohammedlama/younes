import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  categorySchema,
  contactSchema,
  documentSchema,
  videoSchema,
} from '@/lib/validation/schemas';
import {
  generateSafeObjectKey,
  isValidObjectKey,
  validateUploadRequest,
} from '@/lib/cloudflare/r2';
import { createSignedStreamToken } from '@/lib/cloudflare/stream';
import { getDictionary, getDirection, normalizeLocale } from '@/lib/i18n';
import { formatCleanVideoTitle } from '@/lib/data/portfolio';
import {
  buildSignedVideoPlayUrl,
  extractR2VideoObjectKey,
  signVideoPlaybackToken,
  verifyVideoPlaybackToken,
} from '@/lib/security/video-token';

describe('Validation Schemas', () => {
  it('validates contact form payload and rejects invalid email', () => {
    const valid = contactSchema.safeParse({
      name: 'Client Name',
      email: 'client@example.com',
      message: 'Need a 9:16 commercial reel edit.',
    });
    expect(valid.success).toBe(true);

    const invalid = contactSchema.safeParse({
      name: 'Client',
      email: 'not-an-email',
      message: 'Hello',
    });
    expect(invalid.success).toBe(false);
  });

  it('enforces lowercase hyphenated category slugs', () => {
    expect(
      categorySchema.safeParse({
        name: 'Motion Graphics',
        slug: 'motion-graphics',
      }).success
    ).toBe(true);

    expect(
      categorySchema.safeParse({
        name: 'Bad Slug',
        slug: 'Bad Slug!',
      }).success
    ).toBe(false);
  });

  it('restricts document types to cv, certificate, diploma, other', () => {
    expect(
      documentSchema.safeParse({
        name: 'CV',
        document_type: 'cv',
        object_key: 'documents/123-cv.pdf',
      }).success
    ).toBe(true);

    expect(
      documentSchema.safeParse({
        name: 'Invalid',
        document_type: 'executable',
        object_key: 'documents/123.exe',
      }).success
    ).toBe(false);
  });

  it('validates allowed video providers', () => {
    expect(
      videoSchema.safeParse({
        category_id: 1,
        name: 'Reel 1',
        provider: 'cloudflare_stream',
        stream_uid: 'abc123',
      }).success
    ).toBe(true);

    expect(
      videoSchema.safeParse({
        category_id: 1,
        name: 'Reel 1',
        provider: 'unknown_provider',
      }).success
    ).toBe(false);
  });
});

describe('Cloudflare R2 Upload Security', () => {
  it('generates safe object keys and rejects path traversal', () => {
    const key = generateSafeObjectKey('documents', '../../My CV (2026).pdf');
    expect(key.startsWith('documents/')).toBe(true);
    expect(isValidObjectKey(key)).toBe(true);
    expect(isValidObjectKey('videos/reel-01.mp4')).toBe(true);
    expect(isValidObjectKey('../etc/passwd')).toBe(false);
    expect(isValidObjectKey('documents/../../secret.pdf')).toBe(false);
  });

  it('rejects unsupported MIME types and oversized files', () => {
    expect(() => validateUploadRequest('portraits', 'application/x-msdownload', 1024)).toThrow();
    expect(() => validateUploadRequest('portraits', 'image/png', 50 * 1024 * 1024)).toThrow();
    expect(() => validateUploadRequest('documents', 'application/pdf', 1024 * 1024)).not.toThrow();
  });
});

describe('Cloudflare Stream Playback', () => {
  it('falls back to raw UID when signing keys are not configured', () => {
    delete process.env.CLOUDFLARE_STREAM_SIGNING_KEY_ID;
    delete process.env.CLOUDFLARE_STREAM_SIGNING_KEY_PEM;
    expect(createSignedStreamToken('video-uid-123')).toBe('video-uid-123');
  });
});

describe('Supabase No-RLS Schema Invariant', () => {
  it('migration contains zero RLS policies and revokes anon/authenticated grants', () => {
    const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/001_initial_schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    expect(sql.toUpperCase()).not.toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql.toUpperCase()).not.toContain('CREATE POLICY');
    expect(sql).toContain('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated');
  });
});

describe('Bilingual Localization (EN / AR)', () => {
  it('normalizes locales and returns proper LTR/RTL directions', () => {
    expect(normalizeLocale('ar')).toBe('ar');
    expect(normalizeLocale('en')).toBe('en');
    expect(normalizeLocale('fr')).toBe('en');
    expect(getDirection('en')).toBe('ltr');
    expect(getDirection('ar')).toBe('rtl');
  });

  it('has matching top-level and nested keys in en.json and ar.json', () => {
    const en = getDictionary('en');
    const ar = getDictionary('ar');

    const collectKeys = (obj: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(obj).flatMap(([k, v]) => {
        const keyPath = prefix ? `${prefix}.${k}` : k;
        return v && typeof v === 'object' && !Array.isArray(v)
          ? collectKeys(v as Record<string, unknown>, keyPath)
          : [keyPath];
      });

    expect(collectKeys(ar)).toEqual(collectKeys(en));
    expect(collectKeys(en).every((keyPath) => {
      const val = keyPath.split('.').reduce<unknown>((acc, k) => (acc as Record<string, unknown>)[k], ar);
      return typeof val === 'string' && val.trim().length > 0;
    })).toBe(true);
  });
});

describe('Signed Video Playback Protection', () => {
  it('verifies valid tokens and rejects tampered or expired tokens', () => {
    process.env.VIDEO_SIGNING_SECRET = 'test-signing-secret-32-chars-minimum';
    const { exp, sig } = signVideoPlaybackToken(42, 60);

    expect(verifyVideoPlaybackToken(42, String(exp), sig)).toBe(true);
    expect(verifyVideoPlaybackToken(43, String(exp), sig)).toBe(false);
    expect(verifyVideoPlaybackToken(42, String(exp - 120), sig)).toBe(false);
    expect(verifyVideoPlaybackToken(42, String(Math.floor(Date.now() / 1000) - 10), sig)).toBe(false);
    expect(verifyVideoPlaybackToken(42, String(exp), 'tampered')).toBe(false);
    expect(buildSignedVideoPlayUrl(42)).toBe(buildSignedVideoPlayUrl(42));
  });

  it('prevents Vercel serverless origin proxies from streaming R2 binary bytes', () => {
    const r2Path = path.resolve(process.cwd(), 'src/lib/cloudflare/r2.ts');
    const r2Src = fs.readFileSync(r2Path, 'utf8');
    expect(r2Src).not.toContain('getR2ObjectStream');

    const playRoutePath = path.resolve(process.cwd(), 'src/app/api/videos/play/[id]/route.ts');
    const playSrc = fs.readFileSync(playRoutePath, 'utf8');
    expect(playSrc).not.toContain('transformToWebStream');
    expect(playSrc).toContain('createR2PresignedStreamUrl');
  });

  it('extracts safe R2 object keys and rejects non-R2 or traversal paths', () => {
    expect(
      extractR2VideoObjectKey('https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/videos/v21.mp4')
    ).toBe('videos/v21.mp4');
    expect(extractR2VideoObjectKey('/api/videos/stream/videos/reel-01.mp4')).toBe(
      'videos/reel-01.mp4'
    );
    expect(extractR2VideoObjectKey('https://youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(extractR2VideoObjectKey('/api/videos/stream/videos/../../etc/passwd')).toBeNull();
    expect(
      extractR2VideoObjectKey('https://pub-4c24e1ac52c44a3693eedccba8627446.r2.dev/documents/secret.pdf')
    ).toBeNull();
  });
});

describe('Public Video Title Formatting', () => {
  it('strips hashtags, emoji placeholders, file extensions, and cleans draft titles', () => {
    expect(
      formatCleanVideoTitle(
        'Editing is an art and editors are artists 🧑_🎨 🖼️#videoediting #motiongraphics #videoeditor #m',
        'en'
      )
    ).toBe('Editing is an art and editors are artists');

    expect(formatCleanVideoTitle('Testimonial edited', 'en')).toBe('Client Testimonial');
    expect(formatCleanVideoTitle('Testimonial edited', 'ar')).toBe('شهادة عميل');
    expect(formatCleanVideoTitle('v21.mp4', 'en')).toBe('v21');
  });
});

describe('Vercel Cost-Safety & CI Architecture Guardrails', () => {
  it('ensures zero R2 binary proxy streaming across API routes and components', () => {
    const scanFiles = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? scanFiles(full) : [full];
      });

    const apiAndCompFiles = [
      ...scanFiles(path.resolve(process.cwd(), 'src/app/api')),
      ...scanFiles(path.resolve(process.cwd(), 'src/components')),
    ];

    for (const filePath of apiAndCompFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).not.toContain('transformToWebStream');
      expect(content).not.toContain('getR2ObjectStream');
    }
  });

  it('keeps images.unoptimized=true in next.config.ts', () => {
    const nextConfigSrc = fs.readFileSync(path.resolve(process.cwd(), 'next.config.ts'), 'utf8');
    expect(nextConfigSrc).toMatch(/unoptimized\s*:\s*true/);
  });

  it('keeps public pages ISR-cached without force-dynamic', () => {
    const publicPages = [
      'src/app/page.tsx',
      'src/app/work/page.tsx',
      'src/app/about/page.tsx',
      'src/app/process/page.tsx',
      'src/app/privacy/page.tsx',
      'src/app/terms/page.tsx',
    ];
    for (const relPath of publicPages) {
      const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      expect(src).not.toContain('force-dynamic');
      expect(src).toMatch(/export\s+const\s+revalidate\s*=\s*3600/);
    }
  });

  it('excludes static assets from middleware matcher', () => {
    const mwSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/middleware.ts'), 'utf8');
    expect(mwSrc).toContain('_next/static');
    expect(mwSrc).toContain('_next/image');
    expect(mwSrc).toContain('favicon.ico');
    expect(mwSrc).toContain('webp');
    expect(mwSrc).toContain('mp4');
  });

  it('uses HTTPS email (Resend) instead of SMTP sockets and includes OpenNext Cloudflare config', () => {
    const mailerSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/email/mailer.ts'), 'utf8');
    expect(mailerSrc).toContain("from 'resend'");
    expect(mailerSrc).not.toContain('nodemailer');

    const wranglerSrc = fs.readFileSync(path.resolve(process.cwd(), 'wrangler.jsonc'), 'utf8');
    expect(wranglerSrc).toContain('nodejs_compat');
    expect(wranglerSrc).toContain('.open-next/worker.js');

    expect(fs.existsSync(path.resolve(process.cwd(), 'open-next.config.ts'))).toBe(true);
  });
});
