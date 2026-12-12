import { NextResponse } from 'next/server';
import {
  getR2ObjectStream,
  isR2Configured,
  isValidObjectKey,
} from '@/lib/cloudflare/r2';

export const runtime = 'nodejs';

/**
 * Self-hosted HTTP Range (206 Partial Content) video streamer backed by Cloudflare R2.
 * Supports seeking, progressive chunk buffering, and zero paid streaming fees.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  if (!isR2Configured()) {
    return NextResponse.json(
      { ok: false, error: 'R2 storage is not configured.' },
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
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');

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
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Video stream failed.',
      },
      { status: 500 }
    );
  }
}
