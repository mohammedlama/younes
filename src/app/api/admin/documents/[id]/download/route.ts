import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/authorization';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createR2PresignedDownloadUrl, isR2Configured } from '@/lib/cloudflare/r2';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isR2Configured()) {
    return NextResponse.json({ ok: false, error: 'Cloudflare R2 is not configured.' }, { status: 500 });
  }

  try {
    const { id } = await context.params;
    const docId = Number(id);
    if (!Number.isInteger(docId) || docId <= 0) {
      return NextResponse.json({ ok: false, error: 'Invalid document ID' }, { status: 400 });
    }

    const db = createSupabaseAdminClient();
    const { data: doc, error } = await db
      .from('documents')
      .select('id, name, object_key')
      .eq('id', docId)
      .maybeSingle();

    if (error || !doc) {
      return NextResponse.json({ ok: false, error: 'Document not found' }, { status: 404 });
    }

    const signedUrl = await createR2PresignedDownloadUrl(doc.object_key, 120, doc.name);
    return NextResponse.json({ ok: true, downloadUrl: signedUrl });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to generate download link' },
      { status: 500 }
    );
  }
}
