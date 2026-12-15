import { NextResponse } from 'next/server';
import { createSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/**
 * Lightweight Supabase keep-alive & uptime check (< 100 bytes response, no-store).
 */
export async function GET(request: Request) {
  const requiredToken = process.env.HEALTH_TOKEN;
  if (requiredToken && request.headers.get('x-health-token') !== requiredToken) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const ts = Date.now();
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, db: 'unconfigured', ts },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const db = createSupabaseAdminClient();
    const { error } = await db.from('site_settings').select('id').limit(1).maybeSingle();
    if (error) {
      return NextResponse.json(
        { ok: false, db: 'error', ts },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      { ok: true, db: 'connected', ts },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, db: 'error', ts },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
