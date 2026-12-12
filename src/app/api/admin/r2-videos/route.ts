import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/authorization';
import { isR2Configured, listR2Objects } from '@/lib/cloudflare/r2';

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isR2Configured()) {
    return NextResponse.json(
      { ok: false, error: 'Cloudflare R2 is not configured.' },
      { status: 500 }
    );
  }

  try {
    const items = await listR2Objects('videos/');
    return NextResponse.json({ ok: true, items });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to list R2 videos' },
      { status: 500 }
    );
  }
}
