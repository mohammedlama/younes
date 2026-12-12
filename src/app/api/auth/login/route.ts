import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { verifyTurnstileToken } from '@/lib/cloudflare/turnstile';
import { enforceRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { adminLoginSchema } from '@/lib/validation/schemas';
import type { Profile } from '@/types/database';

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured() || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
      return NextResponse.json(
        { ok: false, error: 'Supabase authentication is not configured on this server.' },
        { status: 500 }
      );
    }

    const ip = getClientIp(request.headers);
    const rate = await enforceRateLimit({
      namespace: 'admin-login',
      identifier: ip,
      maxRequests: 10,
      windowSeconds: 900,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many login attempts. Please wait 15 minutes and try again.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Please provide a valid email and password.' },
        { status: 400 }
      );
    }

    const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
    if (!turnstile.ok) {
      return NextResponse.json(
        { ok: false, error: turnstile.error || 'Turnstile verification failed.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { ok: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const adminDb = createSupabaseAdminClient();
    const { data: profile, error: profileError } = await adminDb
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    const typedProfile = profile as Profile | null;
    if (
      profileError ||
      !typedProfile ||
      typedProfile.role !== 'admin' ||
      typedProfile.status !== 'active'
    ) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { ok: false, error: 'Access denied: active administrator account required.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      user: {
        id: data.user.id,
        email: data.user.email,
        full_name: typedProfile.full_name,
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Authentication failed.' },
      { status: 500 }
    );
  }
}
