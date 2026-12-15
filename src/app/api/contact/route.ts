import { NextResponse } from 'next/server';
import { contactSchema } from '@/lib/validation/schemas';
import { enforceRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { verifyTurnstileToken } from '@/lib/cloudflare/turnstile';
import { createSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { sendContactEmail } from '@/lib/email/mailer';

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let rawBody: Record<string, unknown> = {};

    if (contentType.includes('application/json')) {
      rawBody = await request.json();
    } else {
      const text = await request.text();
      rawBody = Object.fromEntries(new URLSearchParams(text));
    }

    const parsed = contactSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid form submission' },
        { status: 400 }
      );
    }

    if (parsed.data._honey.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        delivered: false,
        message: 'Message sent successfully.',
      });
    }

    const ip = getClientIp(request.headers);
    const rate = await enforceRateLimit({
      namespace: 'contact',
      identifier: ip,
      maxRequests: 5,
      windowSeconds: 3600,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many messages sent. Please try again later.' },
        { status: 429 }
      );
    }

    const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
    if (!turnstile.ok) {
      return NextResponse.json(
        { ok: false, error: turnstile.error || 'Turnstile verification failed' },
        { status: 400 }
      );
    }

    let toEmail = process.env.CONTACT_TO_EMAIL || '';
    if (!toEmail && isSupabaseConfigured()) {
      const db = createSupabaseAdminClient();
      const { data } = await db
        .from('portfolio_settings')
        .select('contact_email')
        .limit(1)
        .maybeSingle();
      if (data?.contact_email) {
        toEmail = data.contact_email;
      }
    }
    toEmail = toEmail || 'YOUNESMMR10@GMAIL.COM';

    const result = await sendContactEmail({
      name: parsed.data.name,
      email: parsed.data.email,
      message: parsed.data.message,
      toEmail,
    });

    return NextResponse.json({
      ok: true,
      delivered: result.delivered,
      message: 'Message sent successfully.',
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : 'Unable to send message at this time.',
      },
      { status: 500 }
    );
  }
}
