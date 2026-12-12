import { NextResponse } from 'next/server';
import { createSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { createR2PresignedDownloadUrl, isR2Configured } from '@/lib/cloudflare/r2';

export async function GET() {
  try {
    if (!isSupabaseConfigured() || !isR2Configured()) {
      return NextResponse.json(
        { ok: false, error: 'CV storage is not configured yet.' },
        { status: 404 }
      );
    }

    const db = createSupabaseAdminClient();
    const { data: settings } = await db
      .from('portfolio_settings')
      .select('cv_object_key')
      .limit(1)
      .maybeSingle();

    let objectKey = settings?.cv_object_key || '';

    if (!objectKey) {
      const { data: doc } = await db
        .from('documents')
        .select('object_key')
        .eq('document_type', 'cv')
        .eq('is_displayed', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      objectKey = doc?.object_key || '';
    }

    if (!objectKey) {
      return NextResponse.json({ ok: false, error: 'CV has not been uploaded yet.' }, { status: 404 });
    }

    const signedUrl = await createR2PresignedDownloadUrl(objectKey, 120, 'Younes-Mammeri-CV.pdf');
    return NextResponse.redirect(signedUrl, { status: 302 });
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to generate CV download link.' }, { status: 500 });
  }
}
