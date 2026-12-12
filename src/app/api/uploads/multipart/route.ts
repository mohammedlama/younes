import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/authorization';
import {
  abortR2MultipartUpload,
  completeR2MultipartUpload,
  initR2MultipartUpload,
  isR2Configured,
  signR2MultipartPart,
} from '@/lib/cloudflare/r2';

const initSchema = z.object({
  action: z.literal('init'),
  folder: z.enum(['videos', 'media']).default('videos'),
  filename: z.string().trim().min(1).max(160),
  contentType: z.string().trim().min(3).max(120),
  sizeBytes: z.coerce.number().int().positive(),
});

const signPartSchema = z.object({
  action: z.literal('sign-part'),
  objectKey: z.string().trim().min(1),
  uploadId: z.string().trim().min(1),
  partNumber: z.coerce.number().int().min(1).max(10000),
});

const completeSchema = z.object({
  action: z.literal('complete'),
  objectKey: z.string().trim().min(1),
  uploadId: z.string().trim().min(1),
  parts: z
    .array(
      z.object({
        PartNumber: z.coerce.number().int().min(1),
        ETag: z.string().trim().min(1),
      })
    )
    .min(1),
});

const abortSchema = z.object({
  action: z.literal('abort'),
  objectKey: z.string().trim().min(1),
  uploadId: z.string().trim().min(1),
});

const multipartSchema = z.discriminatedUnion('action', [
  initSchema,
  signPartSchema,
  completeSchema,
  abortSchema,
]);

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
    const parsed = multipartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid multipart request' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.action === 'init') {
      const result = await initR2MultipartUpload(data);
      return NextResponse.json({ ok: true, ...result });
    }
    if (data.action === 'sign-part') {
      const result = await signR2MultipartPart(data);
      return NextResponse.json({ ok: true, ...result });
    }
    if (data.action === 'complete') {
      const result = await completeR2MultipartUpload(data);
      return NextResponse.json({ ok: true, ...result });
    }
    await abortR2MultipartUpload(data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Multipart operation failed' },
      { status: 400 }
    );
  }
}
