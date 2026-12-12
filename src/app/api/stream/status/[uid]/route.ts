import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/authorization';
import {
  buildStreamPlaybackUrls,
  getStreamVideoDetails,
  isStreamConfigured,
} from '@/lib/cloudflare/stream';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export async function GET(
  _request: Request,
  context: { params: Promise<{ uid: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isStreamConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Cloudflare Stream is not configured.' },
      { status: 500 }
    );
  }

  try {
    const { uid } = await context.params;
    const details = await getStreamVideoDetails(uid);

    const dbStatus =
      details.state === 'ready' || details.readyToStream
        ? 'ready'
        : details.state === 'error'
          ? 'failed'
          : 'processing';

    const urls = buildStreamPlaybackUrls(uid);

    const db = createSupabaseAdminClient();
    await db
      .from('videos')
      .update({
        status: dbStatus,
        video_url: dbStatus === 'ready' ? urls.hlsUrl : undefined,
        thumbnail_url: details.thumbnail || urls.thumbnailUrl,
      })
      .eq('stream_uid', uid);

    return NextResponse.json({
      ok: true,
      uid,
      status: dbStatus,
      readyToStream: details.readyToStream,
      pctComplete: details.pctComplete,
      thumbnailUrl: details.thumbnail || urls.thumbnailUrl,
      hlsUrl: urls.hlsUrl,
      errorReasonText: details.errorReasonText,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to fetch Stream status' },
      { status: 500 }
    );
  }
}
