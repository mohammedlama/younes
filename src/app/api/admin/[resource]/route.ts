import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/authorization';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  COLLECTION_RESOURCES,
  type CollectionResourceKey,
  getOverviewStats,
  handleCollectionDelete,
  handleCollectionGet,
  handleCollectionPatch,
  handleCollectionPost,
  handleHeroPut,
  handleProfilePut,
  handleSiteSettingsPut,
} from '@/lib/admin/resource-handler';

function isCollectionResource(value: string): value is CollectionResourceKey {
  return value in COLLECTION_RESOURCES;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { resource } = await context.params;
  const db = createSupabaseAdminClient();

  if (resource === 'overview') {
    const overview = await getOverviewStats();
    return NextResponse.json({ ok: true, ...overview });
  }

  if (resource === 'profile') {
    const { data: settings } = await db
      .from('portfolio_settings')
      .select('contact_email, phone')
      .limit(1)
      .maybeSingle();
    return NextResponse.json({
      ok: true,
      profile: auth.admin.profile,
      contact_email: settings?.contact_email || '',
      phone: settings?.phone || '',
    });
  }

  if (resource === 'hero') {
    const { data } = await db.from('portfolio_settings').select('*').limit(1).maybeSingle();
    return NextResponse.json({ ok: true, settings: data });
  }

  if (resource === 'settings') {
    const [siteRes, portfolioRes] = await Promise.all([
      db.from('site_settings').select('*').limit(1).maybeSingle(),
      db.from('portfolio_settings').select('*').limit(1).maybeSingle(),
    ]);
    return NextResponse.json({
      ok: true,
      siteSettings: siteRes.data,
      portfolioSettings: portfolioRes.data,
    });
  }

  if (isCollectionResource(resource)) {
    return handleCollectionGet(resource);
  }

  return NextResponse.json({ ok: false, error: 'Unknown admin resource' }, { status: 404 });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { resource } = await context.params;
  if (!isCollectionResource(resource)) {
    return NextResponse.json({ ok: false, error: 'POST not supported for resource' }, { status: 405 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  return handleCollectionPost(resource, body);
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { resource } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  if (resource === 'profile') {
    return handleProfilePut(auth.admin.userId, body);
  }
  if (resource === 'hero') {
    return handleHeroPut(body);
  }
  if (resource === 'settings') {
    return handleSiteSettingsPut(body);
  }

  return NextResponse.json({ ok: false, error: 'PUT not supported for resource' }, { status: 405 });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { resource } = await context.params;
  if (!isCollectionResource(resource)) {
    return NextResponse.json({ ok: false, error: 'PATCH not supported for resource' }, { status: 405 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  return handleCollectionPatch(resource, body as Record<string, unknown>);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { resource } = await context.params;
  if (!isCollectionResource(resource)) {
    return NextResponse.json({ ok: false, error: 'DELETE not supported for resource' }, { status: 405 });
  }

  const { searchParams } = new URL(request.url);
  const idParam = searchParams.get('id');
  const body = idParam ? null : await request.json().catch(() => null);
  const id = Number(idParam || body?.id);

  return handleCollectionDelete(resource, id);
}
