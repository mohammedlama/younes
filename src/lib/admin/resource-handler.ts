import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import type { ZodTypeAny } from 'zod';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { deleteR2Object } from '@/lib/cloudflare/r2';
import { buildStreamPlaybackUrls, deleteStreamVideo } from '@/lib/cloudflare/stream';
import {
  categorySchema,
  documentSchema,
  featuredProjectSchema,
  heroSettingsSchema,
  profileUpdateSchema,
  siteSettingsSchema,
  skillSchema,
  socialLinkSchema,
  statisticSchema,
  testimonialSchema,
  videoSchema,
} from '@/lib/validation/schemas';

export const COLLECTION_RESOURCES = {
  statistics: { table: 'statistics', schema: statisticSchema, orderBy: 'sort_order' },
  categories: { table: 'video_categories', schema: categorySchema, orderBy: 'sort_order' },
  videos: { table: 'videos', schema: videoSchema, orderBy: 'sort_order' },
  'featured-projects': {
    table: 'featured_projects',
    schema: featuredProjectSchema,
    orderBy: 'sort_order',
  },
  skills: { table: 'skills', schema: skillSchema, orderBy: 'sort_order' },
  documents: { table: 'documents', schema: documentSchema, orderBy: 'created_at' },
  'social-links': { table: 'social_links', schema: socialLinkSchema, orderBy: 'sort_order' },
  testimonials: { table: 'testimonials', schema: testimonialSchema, orderBy: 'sort_order' },
} as const;

export type CollectionResourceKey = keyof typeof COLLECTION_RESOURCES;

export function revalidatePublicSite() {
  revalidatePath('/');
  revalidatePath('/work');
  revalidatePath('/about');
  revalidatePath('/process');
  revalidatePath('/privacy');
  revalidatePath('/terms');
}

export async function getOverviewStats() {
  const db = createSupabaseAdminClient();
  const [videosRes, categoriesRes, skillsRes, docsRes] = await Promise.all([
    db.from('videos').select('id, status, is_displayed, updated_at, name').order('updated_at', { ascending: false }),
    db.from('video_categories').select('id', { count: 'exact', head: true }),
    db.from('skills').select('id', { count: 'exact', head: true }),
    db.from('documents').select('id', { count: 'exact', head: true }),
  ]);

  const videos = videosRes.data || [];
  const totalVideos = videos.length;
  const publishedVideos = videos.filter((v) => v.is_displayed && v.status === 'ready').length;
  const draftVideos = videos.filter((v) => !v.is_displayed).length;
  const processingVideos = videos.filter((v) => v.status === 'uploading' || v.status === 'processing').length;
  const failedVideos = videos.filter((v) => v.status === 'failed').length;

  return {
    totalVideos,
    publishedVideos,
    draftVideos,
    processingVideos,
    failedVideos,
    totalCategories: categoriesRes.count ?? 0,
    totalSkills: skillsRes.count ?? 0,
    totalDocuments: docsRes.count ?? 0,
    recentVideos: videos.slice(0, 5),
  };
}

export async function handleCollectionGet(resource: CollectionResourceKey) {
  const config = COLLECTION_RESOURCES[resource];
  const db = createSupabaseAdminClient();

  const selectQuery =
    resource === 'videos'
      ? '*, category:video_categories(id, name, slug)'
      : resource === 'featured-projects'
        ? '*, video:videos(id, name, provider, video_url, stream_uid, thumbnail_url)'
        : '*';

  const { data, error } = await db
    .from(config.table)
    .select(selectQuery)
    .order(config.orderBy, { ascending: resource !== 'documents' });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, items: data || [] });
}

export async function handleCollectionPost(resource: CollectionResourceKey, body: unknown) {
  const config = COLLECTION_RESOURCES[resource];
  const parsed = (config.schema as ZodTypeAny).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const payload = { ...parsed.data };

  if (
    resource === 'videos' &&
    payload.provider === 'cloudflare_stream' &&
    payload.stream_uid &&
    !payload.video_url
  ) {
    const urls = buildStreamPlaybackUrls(payload.stream_uid);
    payload.video_url = urls.hlsUrl;
    if (!payload.thumbnail_url) {
      payload.thumbnail_url = urls.thumbnailUrl;
    }
  }

  const db = createSupabaseAdminClient();
  const { data, error } = await db.from(config.table).insert(payload).select('*').single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  revalidatePublicSite();
  return NextResponse.json({ ok: true, item: data }, { status: 201 });
}

export async function handleCollectionPatch(resource: CollectionResourceKey, body: Record<string, unknown>) {
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, error: 'Valid item id is required' }, { status: 400 });
  }

  const { id: _ignored, ...rest } = body;
  const config = COLLECTION_RESOURCES[resource];
  const parsed = (config.schema as ZodTypeAny).safeParse(rest);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const payload = { ...parsed.data };
  if (
    resource === 'videos' &&
    payload.provider === 'cloudflare_stream' &&
    payload.stream_uid &&
    !payload.video_url
  ) {
    const urls = buildStreamPlaybackUrls(payload.stream_uid);
    payload.video_url = urls.hlsUrl;
  }

  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from(config.table)
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  revalidatePublicSite();
  return NextResponse.json({ ok: true, item: data });
}

export async function handleCollectionDelete(resource: CollectionResourceKey, id: number) {
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, error: 'Valid item id is required' }, { status: 400 });
  }

  const db = createSupabaseAdminClient();
  const config = COLLECTION_RESOURCES[resource];

  if (resource === 'categories') {
    const { count } = await db
      .from('videos')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id);

    if ((count ?? 0) > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: `Cannot delete category while ${count} video(s) are assigned to it. Reassign or delete those videos first.`,
        },
        { status: 409 }
      );
    }
  }

  if (resource === 'videos') {
    const { data: existing } = await db
      .from('videos')
      .select('stream_uid, thumbnail_object_key')
      .eq('id', id)
      .maybeSingle();

    if (existing?.stream_uid) {
      await deleteStreamVideo(existing.stream_uid).catch(() => {});
    }
    if (existing?.thumbnail_object_key) {
      await deleteR2Object(existing.thumbnail_object_key).catch(() => {});
    }
  }

  if (resource === 'documents') {
    const { data: existing } = await db
      .from('documents')
      .select('object_key')
      .eq('id', id)
      .maybeSingle();

    if (existing?.object_key) {
      await deleteR2Object(existing.object_key).catch(() => {});
    }
  }

  const { error } = await db.from(config.table).delete().eq('id', id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  revalidatePublicSite();
  return NextResponse.json({ ok: true });
}

export async function handleProfilePut(userId: string, body: unknown) {
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const db = createSupabaseAdminClient();
  const { contact_email, phone, ...profileFields } = parsed.data;

  const { data: profile, error: profileError } = await db
    .from('users')
    .update(profileFields)
    .eq('id', userId)
    .select('id, email, full_name, role, status, bio, avatar_url, location, professional_title, created_at, updated_at')
    .single();

  if (profileError) {
    return NextResponse.json({ ok: false, error: profileError.message }, { status: 400 });
  }

  if (contact_email !== undefined || phone !== undefined) {
    const { data: existingSettings } = await db
      .from('portfolio_settings')
      .select('id')
      .limit(1)
      .maybeSingle();

    if (existingSettings?.id) {
      await db
        .from('portfolio_settings')
        .update({
          ...(contact_email !== undefined ? { contact_email } : {}),
          ...(phone !== undefined ? { phone } : {}),
        })
        .eq('id', existingSettings.id);
    }
  }

  revalidatePublicSite();
  return NextResponse.json({ ok: true, profile });
}

export async function handleHeroPut(body: unknown) {
  const parsed = heroSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const db = createSupabaseAdminClient();
  const { data: existing } = await db
    .from('portfolio_settings')
    .select('id')
    .limit(1)
    .maybeSingle();

  const result = existing?.id
    ? await db.from('portfolio_settings').update(parsed.data).eq('id', existing.id).select('*').single()
    : await db.from('portfolio_settings').insert(parsed.data).select('*').single();

  if (result.error) {
    return NextResponse.json({ ok: false, error: result.error.message }, { status: 400 });
  }

  revalidatePublicSite();
  return NextResponse.json({ ok: true, settings: result.data });
}

export async function handleSiteSettingsPut(body: unknown) {
  const parsed = siteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const { contact_email, phone, work_teaser_title, work_teaser_subtitle, contact_title, contact_pill, ...siteFields } =
    parsed.data;

  const db = createSupabaseAdminClient();
  const { data: existingSite } = await db.from('site_settings').select('id').limit(1).maybeSingle();

  const siteRes = existingSite?.id
    ? await db.from('site_settings').update(siteFields).eq('id', existingSite.id).select('*').single()
    : await db.from('site_settings').insert(siteFields).select('*').single();

  if (siteRes.error) {
    return NextResponse.json({ ok: false, error: siteRes.error.message }, { status: 400 });
  }

  const portfolioUpdates: Record<string, unknown> = {};
  if (contact_email !== undefined) portfolioUpdates.contact_email = contact_email;
  if (phone !== undefined) portfolioUpdates.phone = phone;
  if (work_teaser_title !== undefined) portfolioUpdates.work_teaser_title = work_teaser_title;
  if (work_teaser_subtitle !== undefined) portfolioUpdates.work_teaser_subtitle = work_teaser_subtitle;
  if (contact_title !== undefined) portfolioUpdates.contact_title = contact_title;
  if (contact_pill !== undefined) portfolioUpdates.contact_pill = contact_pill;

  if (Object.keys(portfolioUpdates).length > 0) {
    const { data: existingPortfolio } = await db
      .from('portfolio_settings')
      .select('id')
      .limit(1)
      .maybeSingle();

    if (existingPortfolio?.id) {
      await db.from('portfolio_settings').update(portfolioUpdates).eq('id', existingPortfolio.id);
    }
  }

  revalidatePublicSite();
  return NextResponse.json({ ok: true, siteSettings: siteRes.data });
}
