import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import type { Profile } from '@/types/database';

export interface VerifiedAdmin {
  userId: string;
  email: string;
  profile: Profile;
}

/**
 * Verifies the authenticated Supabase user on the server using `getUser()`
 * (validates JWT against Supabase Auth server) and checks `profiles.role === 'admin'`
 * and `profiles.status === 'active'`.
 */
export async function getVerifiedAdmin(): Promise<VerifiedAdmin | null> {
  if (!isSupabaseConfigured() || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return null;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const adminDb = createSupabaseAdminClient();
    const { data: profile, error: profileError } = await adminDb
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return null;
    }

    const typedProfile = profile as Profile;
    if (typedProfile.role !== 'admin' || typedProfile.status !== 'active') {
      return null;
    }

    return {
      userId: user.id,
      email: user.email || typedProfile.email,
      profile: typedProfile,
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
