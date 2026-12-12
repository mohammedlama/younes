import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/authorization';
import { createStreamDirectUpload, isStreamConfigured } from '@/lib/cloudflare/stream';

const directUploadSchema = z.object({
  name: z.string().trim().max(160).optional(),
  maxDurationSeconds: z.coerce.number().int().min(10).max(3600).optional(),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isStreamConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Cloudflare Stream is not configured.' },
      { status: 500 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = directUploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid Stream upload parameters' },
        { status: 400 }
      );
    }

    const result = await createStreamDirectUpload({
      maxDurationSeconds: parsed.data.maxDurationSeconds,
      meta: parsed.data.name ? { name: parsed.data.name } : undefined,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to create Stream upload URL' },
      { status: 500 }
    );
  }
}
