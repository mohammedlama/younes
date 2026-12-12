import nodemailer from 'nodemailer';
import { getRedisClient, isRedisConfigured } from '@/lib/redis';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

export async function sendContactEmail(params: {
  name: string;
  email: string;
  message: string;
  toEmail: string;
}): Promise<{ delivered: 'smtp' | 'redis_queue' }> {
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

  if (!isSmtpConfigured()) {
    if (isRedisConfigured()) {
      return { delivered: 'redis_queue' };
    }
    throw new Error('SMTP email credentials are not configured');
  }

  const port = Number(process.env.SMTP_PORT || '465');
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === 'true'
    : port === 465;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const fromEmail = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER!;
  const escapedName = escapeHtml(name);
  const escapedEmail = escapeHtml(email);
  const escapedMessage = escapeHtml(message).replace(/\n/g, '<br>');

  await transporter.sendMail({
    from: `"Younes Portfolio" <${fromEmail}>`,
    to: toEmail,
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

  return { delivered: 'smtp' };
}
