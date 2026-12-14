import { NextResponse } from 'next/server';
import { getVerifiedAdmin } from '@/lib/auth/authorization';
import { createR2PresignedPlaybackUrl, isR2Configured } from '@/lib/cloudflare/r2';
import { enforceRateLimit, getClientIp } from '@/lib/security/rate-limit';
import {
  extractR2VideoObjectKey,
  verifyVideoPlaybackToken,
} from '@/lib/security/video-token';
import { createSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isR2Configured() || !isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Video delivery is unavailable.' },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const videoId = Number(id);
  if (!Number.isInteger(videoId) || videoId <= 0) {
    return NextResponse.json({ ok: false, error: 'Invalid video identifier.' }, { status: 400 });
  }

  const url = new URL(request.url);
  const exp = url.searchParams.get('exp');
  const sig = url.searchParams.get('sig');

  const adminSession = await getVerifiedAdmin();
  const hasValidToken = verifyVideoPlaybackToken(videoId, exp, sig);

  if (!adminSession && !hasValidToken) {
    return NextResponse.json(
      { ok: false, error: 'Playback token is invalid or expired.' },
      { status: 403 }
    );
  }

  if (!adminSession) {
    const ip = getClientIp(request.headers);
    const limit = await enforceRateLimit({
      namespace: 'video-play',
      identifier: ip,
      maxRequests: 180,
      windowSeconds: 60,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many playback requests.' },
        { status: 429 }
      );
    }
  }

  try {
    const db = createSupabaseAdminClient();
    const { data: video, error } = await db
      .from('videos')
      .select('id, video_url, status, is_displayed')
      .eq('id', videoId)
      .maybeSingle();

    if (error || !video) {
      return NextResponse.json({ ok: false, error: 'Video not found.' }, { status: 404 });
    }

    if (!adminSession && (!video.is_displayed || video.status !== 'ready')) {
      return NextResponse.json({ ok: false, error: 'Video is not available.' }, { status: 404 });
    }

    const objectKey = extractR2VideoObjectKey(video.video_url || '');
    if (!objectKey) {
      return NextResponse.json({ ok: false, error: 'Video source not found.' }, { status: 404 });
    }

    // Issue a short-lived (180s) presigned R2 edge URL so Cloudflare R2 handles HTTP 206 byte ranges
    // natively without dropping long-lived connections through Vercel Serverless Functions.
    const signedPlaybackUrl = await createR2PresignedPlaybackUrl(objectKey, 180);
    return NextResponse.redirect(signedPlaybackUrl, {
      status: 302,
      headers: {
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to play video.' },
      { status: 500 }
    );
  }
}
