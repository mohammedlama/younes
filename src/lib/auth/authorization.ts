import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/lib/auth/session';
import type { Profile } from '@/types/database';

export interface VerifiedAdmin {
  userId: string;
  email: string;
  profile: Profile;
}

/**
 * Verifies the signed HTTP-only admin session cookie against `public.users`
 * on the server and ensures `role === 'admin'` and `status === 'active'`.
 */
export async function getVerifiedAdmin(): Promise<VerifiedAdmin | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!token) {
      return null;
    }

    const session = verifyAdminSessionToken(token);
    if (!session) {
      return null;
    }

    const adminDb = createSupabaseAdminClient();
    const { data: user, error } = await adminDb
      .from('users')
      .select('id, email, full_name, role, status, bio, avatar_url, location, professional_title, created_at, updated_at')
      .eq('id', session.sub)
      .maybeSingle();

    if (error || !user) {
      return null;
    }

    const typedUser = user as Profile;
    if (typedUser.role !== 'admin' || typedUser.status !== 'active') {
      return null;
    }

    return {
      userId: typedUser.id,
      email: typedUser.email,
      profile: typedUser,
    };
  } catch {
    return null;
  }
}

export async function requireAdminApi(): Promise<
  { ok: true; admin: VerifiedAdmin } | { ok: false; response: NextResponse }
> {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Unauthorized: active administrator session required' },
        { status: 401 }
      ),
    };
  }

  return { ok: true, admin };
}
