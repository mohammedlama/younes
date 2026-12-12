import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/authorization';
import {
  getR2ObjectStream,
  isR2Configured,
  isValidObjectKey,
} from '@/lib/cloudflare/r2';

export const runtime = 'nodejs';

/**
 * Admin-only R2 video streamer for managing/previewing original files.
 * Public visitors must use short-lived signed URLs via `/api/videos/play/[id]`.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isR2Configured()) {
    return NextResponse.json(
      { ok: false, error: 'Video storage is not configured.' },
      { status: 500 }
    );
  }

  try {
    const { key } = await context.params;
    const objectKey = (key || []).join('/');

    if (!isValidObjectKey(objectKey) || !(objectKey.startsWith('media/') || objectKey.startsWith('videos/'))) {
      return NextResponse.json(
        { ok: false, error: 'Invalid video stream key.' },
        { status: 400 }
      );
    }

    const range = request.headers.get('range') || undefined;
    const s3Response = await getR2ObjectStream(objectKey, range);

    if (!s3Response.Body) {
      return NextResponse.json({ ok: false, error: 'Video not found.' }, { status: 404 });
    }

    const webStream = s3Response.Body.transformToWebStream();
    const headers = new Headers();
    headers.set('Content-Type', s3Response.ContentType || 'video/mp4');
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Disposition', 'inline');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cache-Control', 'private, no-store');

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
      { ok: false, error: 'Video stream failed.' },
      { status: 500 }
    );
  }
}
