import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/authorization';
import {
  createR2PresignedStreamUrl,
  isR2Configured,
  isValidObjectKey,
} from '@/lib/cloudflare/r2';

/**
 * Admin-only R2 video redirector: returns a 302 redirect to a short-lived R2 Presigned GET URL
 * so zero media bytes ever pass through Vercel Serverless Functions.
 */
export async function GET(
  _request: Request,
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

    const signedR2Url = await createR2PresignedStreamUrl(objectKey, 1800, 0);
    return NextResponse.redirect(signedR2Url, {
      status: 302,
      headers: {
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to generate video stream URL.' },
      { status: 500 }
    );
  }
}
