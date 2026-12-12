import { NextResponse } from 'next/server';
import { createSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { verifyTurnstileToken } from '@/lib/cloudflare/turnstile';
import { enforceRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { adminLoginSchema } from '@/lib/validation/schemas';
import {
  ADMIN_SESSION_COOKIE,
  getSessionCookieOptions,
  signAdminSessionToken,
  verifyPassword,
} from '@/lib/auth/session';

interface PublicUserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: string;
  status: string;
}

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { ok: false, error: 'Supabase database credentials are not configured on this server.' },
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

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const adminDb = createSupabaseAdminClient();
    const { data: user, error } = await adminDb
      .from('users')
      .select('id, email, password_hash, full_name, role, status')
      .ilike('email', normalizedEmail)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { ok: false, error: `Database error: ${error.message}` },
        { status: 500 }
      );
    }

    const typedUser = user as PublicUserRow | null;
    if (!typedUser || !verifyPassword(parsed.data.password, typedUser.password_hash)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    if (typedUser.role !== 'admin' || typedUser.status !== 'active') {
      return NextResponse.json(
        { ok: false, error: 'Access denied: active administrator account required.' },
        { status: 403 }
      );
    }

    const token = signAdminSessionToken(typedUser.id, typedUser.email);
    const response = NextResponse.json({
      ok: true,
      user: {
        id: typedUser.id,
        email: typedUser.email,
        full_name: typedUser.full_name,
      },
    });

    response.cookies.set(ADMIN_SESSION_COOKIE, token, getSessionCookieOptions());
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Authentication failed.' },
      { status: 500 }
    );
  }
}
