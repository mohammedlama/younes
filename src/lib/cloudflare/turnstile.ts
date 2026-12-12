export async function verifyTurnstileToken(
  token: string,
  remoteIp: string
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  // In local development without Turnstile secret configured, allow bypass only when explicitly unconfigured
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      return { ok: false, error: 'TURNSTILE_SECRET_KEY is not configured' };
    }
    return { ok: true };
  }

  if (!token) {
    return { ok: false, error: 'Please complete the security verification' };
  }

  const body = new URLSearchParams({
    secret,
    response: token,
    remoteip: remoteIp,
  });

  try {
    const response = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      }
    );

    if (!response.ok) {
      return { ok: false, error: 'Turnstile verification service unavailable' };
    }

    const data = await response.json();
    if (!data.success) {
      return { ok: false, error: 'Security verification failed. Please try again.' };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: 'Security verification request failed' };
  }
}
