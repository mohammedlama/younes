import { Resend } from 'resend';
import { getRedisClient, isRedisConfigured } from '@/lib/redis';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendContactEmail(params: {
  name: string;
  email: string;
  message: string;
  toEmail: string;
}): Promise<{ delivered: 'resend' | 'redis_queue' }> {
  const { name, email, message, toEmail } = params;

  // Persist a backup copy in Upstash Redis when configured
  if (isRedisConfigured()) {
    try {
      const redis = getRedisClient();
      await redis.lpush(
        'contact:submissions',
        JSON.stringify({
          name,
          email,
          message,
          toEmail,
          createdAt: new Date().toISOString(),
        })
      );
      await redis.ltrim('contact:submissions', 0, 199);
    } catch {
      // Do not fail email delivery if backup logging fails
    }
  }

  if (!isResendConfigured()) {
    if (isRedisConfigured()) {
      return { delivered: 'redis_queue' };
    }
    throw new Error('RESEND_API_KEY is not configured');
  }

  const resend = new Resend(process.env.RESEND_API_KEY!.trim());
  const rawFrom =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    process.env.SMTP_FROM_EMAIL?.trim() ||
    'contact@younesmammeri.cv';
  const fromAddress = rawFrom.includes('<') ? rawFrom : `Contact Form <${rawFrom}>`;

  const escapedName = escapeHtml(name);
  const escapedEmail = escapeHtml(email);
  const escapedMessage = escapeHtml(message).replace(/\n/g, '<br>');

  const { error } = await resend.emails.send({
    from: fromAddress,
    to: [toEmail],
    replyTo: email,
    subject: `Portfolio inquiry from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111;">
        <h2>New portfolio contact submission</h2>
        <p><strong>Name:</strong> ${escapedName}</p>
        <p><strong>Email:</strong> ${escapedEmail}</p>
        <p><strong>Message:</strong><br>${escapedMessage}</p>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message || 'Unable to send email via Resend');
  }

  return { delivered: 'resend' };
}
