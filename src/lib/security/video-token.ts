import crypto from 'crypto';
import { isValidObjectKey } from '@/lib/cloudflare/r2';

const DEFAULT_PLAYBACK_TTL_SECONDS = 900; // 15 minutes

function getVideoSigningSecret(): string {
  const secret =
    process.env.VIDEO_SIGNING_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.R2_SECRET_ACCESS_KEY;

  if (!secret) {
    throw new Error('Video signing secret is not configured');
  }
  return secret;
}

export function signVideoPlaybackToken(
  videoId: number,
  ttlSeconds = DEFAULT_PLAYBACK_TTL_SECONDS
): { exp: number; sig: string } {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `video:${videoId}:${exp}`;
  const sig = crypto
    .createHmac('sha256', getVideoSigningSecret())
    .update(payload)
    .digest('hex');

  return { exp, sig };
}

export function verifyVideoPlaybackToken(
  videoId: number,
  expParam: string | null,
  sigParam: string | null
): boolean {
  if (!Number.isInteger(videoId) || videoId <= 0 || !expParam || !sigParam) {
    return false;
  }

  const exp = Number(expParam);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const payload = `video:${videoId}:${exp}`;
  const expected = crypto
    .createHmac('sha256', getVideoSigningSecret())
    .update(payload)
    .digest('hex');

  const sigBuf = Buffer.from(sigParam, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function buildSignedVideoPlayUrl(videoId: number): string {
  // Quantize expiration to 10-minute buckets (valid 15-25 min) so browser caches signed URLs
  // across navigations and language switches instead of aborting/re-fetching video streams.
  const nowSec = Math.floor(Date.now() / 1000);
  const bucketTtl = Math.ceil(nowSec / 600) * 600 + 900 - nowSec;
  const { exp, sig } = signVideoPlaybackToken(videoId, bucketTtl);
  return `/api/videos/play/${videoId}?exp=${exp}&sig=${sig}`;
}

/**
 * Extracts a safe R2 object key (`videos/...` or `media/...`) from a stored R2 URL or stream path.
 * Returns null for external providers (YouTube, Vimeo, Cloudflare Stream) or invalid keys.
 */
export function extractR2VideoObjectKey(videoUrl: string): string | null {
  if (!videoUrl) return null;

  let candidate = '';
  if (videoUrl.startsWith('/api/videos/stream/')) {
    candidate = videoUrl.slice('/api/videos/stream/'.length).split('?')[0] || '';
  } else {
    try {
      const parsed = new URL(videoUrl);
      const isR2Host =
        parsed.hostname.endsWith('.r2.dev') ||
        parsed.hostname.endsWith('.r2.cloudflarestorage.com') ||
        (process.env.R2_PUBLIC_BASE_URL &&
          parsed.origin === new URL(process.env.R2_PUBLIC_BASE_URL).origin);

      if (!isR2Host) return null;
      candidate = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
    } catch {
      return null;
    }
  }

  // Decode URL-encoded filenames (e.g. spaces) only if valid key characters remain safe
  const normalized = candidate.replace(/%20/g, ' ');
  if (
    !(normalized.startsWith('videos/') || normalized.startsWith('media/')) ||
    normalized.includes('..')
  ) {
    return null;
  }

  // Strict check for standard keys; allow space in legacy imported keys while blocking traversal
  if (isValidObjectKey(candidate) || /^(videos|media)\/[a-zA-Z0-9 ._()\-]+$/.test(normalized)) {
    return normalized;
  }

  return null;
}
