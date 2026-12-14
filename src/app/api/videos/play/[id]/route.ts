import { NextResponse } from 'next/server';
import { getVerifiedAdmin } from '@/lib/auth/authorization';
import { getR2ObjectStream, isR2Configured } from '@/lib/cloudflare/r2';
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

  // Rate limit public playback requests per IP (generous for seeking/range requests)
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

    const range = request.headers.get('range') || undefined;
    const s3Response = await getR2ObjectStream(objectKey, range);

    if (!s3Response.Body) {
      return NextResponse.json({ ok: false, error: 'Video stream unavailable.' }, { status: 404 });
    }

    const webStream = s3Response.Body.transformToWebStream();
    if (request.signal.aborted) {
      await webStream.cancel().catch(() => {});
      return new Response(null, { status: 499 });
    }
    request.signal.addEventListener(
      'abort',
      () => {
        void webStream.cancel().catch(() => {});
      },
      { once: true }
    );

    const headers = new Headers();
    headers.set('Content-Type', s3Response.ContentType || 'video/mp4');
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Disposition', 'inline');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cache-Control', 'private, max-age=300');

    if (s3Response.ContentLength !== undefined) {
      headers.set('Content-Length', String(s3Response.ContentLength));
    }
    if (s3Response.ContentRange) {
      headers.set('Content-Range', s3Response.ContentRange);
    }

    return new Response(webStream, {
      status: range && s3Response.ContentRange ? 206 : 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to stream video.' },
      { status: 500 }
    );
  }
}
