import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/authorization';
import { createR2PresignedUploadUrl, isR2Configured } from '@/lib/cloudflare/r2';

const presignSchema = z.object({
  folder: z.enum(['portraits', 'thumbnails', 'documents', 'media', 'videos']),
  filename: z.string().trim().min(1).max(160),
  contentType: z.string().trim().min(3).max(120),
  sizeBytes: z.coerce.number().int().positive(),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isR2Configured()) {
    return NextResponse.json(
      { ok: false, error: 'Cloudflare R2 is not configured.' },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const parsed = presignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid upload request' },
        { status: 400 }
      );
    }

    const result = await createR2PresignedUploadUrl(parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to create upload URL' },
      { status: 400 }
    );
  }
}
