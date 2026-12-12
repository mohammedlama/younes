import crypto from 'crypto';

export function isStreamConfigured(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_STREAM_ACCOUNT_ID &&
      process.env.CLOUDFLARE_STREAM_API_TOKEN
  );
}

function getStreamConfig() {
  const accountId =
    process.env.CLOUDFLARE_STREAM_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_STREAM_API_TOKEN;
  const customerSubdomain = process.env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN;

  if (!accountId || !apiToken) {
    throw new Error('Cloudflare Stream credentials are not configured');
  }

  return { accountId, apiToken, customerSubdomain };
}

export interface StreamDirectUploadResponse {
  uploadURL: string;
  uid: string;
}

export async function createStreamDirectUpload(params?: {
  maxDurationSeconds?: number;
  meta?: Record<string, string>;
}): Promise<StreamDirectUploadResponse> {
  const { accountId, apiToken } = getStreamConfig();
  const allowedOrigins = (process.env.CLOUDFLARE_STREAM_ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/direct_upload`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        maxDurationSeconds: params?.maxDurationSeconds ?? 600,
        requireSignedURLs: Boolean(
          process.env.CLOUDFLARE_STREAM_SIGNING_KEY_ID &&
            process.env.CLOUDFLARE_STREAM_SIGNING_KEY_PEM
        ),
        ...(allowedOrigins.length > 0 ? { allowedOrigins } : {}),
        ...(params?.meta ? { meta: params.meta } : {}),
      }),
    }
  );

  const json = await response.json();
  if (!response.ok || !json.success) {
    const msg = json?.errors?.[0]?.message || `Cloudflare Stream error (${response.status})`;
    throw new Error(msg);
  }

  return {
    uploadURL: json.result.uploadURL,
    uid: json.result.uid,
  };
}

export interface StreamVideoStatus {
  uid: string;
  readyToStream: boolean;
  state: 'queued' | 'inprogress' | 'ready' | 'error' | string;
  pctComplete?: string;
  thumbnail?: string;
  duration?: number;
  playback?: {
    hls?: string;
    dash?: string;
  };
  errorReasonText?: string;
}

export async function getStreamVideoDetails(uid: string): Promise<StreamVideoStatus> {
  const { accountId, apiToken } = getStreamConfig();

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/${encodeURIComponent(uid)}`,
    {
      headers: {
        Authorization: `Bearer ${apiToken}`,
      },
      cache: 'no-store',
    }
  );

  const json = await response.json();
  if (!response.ok || !json.success) {
    const msg = json?.errors?.[0]?.message || `Stream lookup failed (${response.status})`;
    throw new Error(msg);
  }

  const r = json.result;
  return {
    uid: r.uid,
    readyToStream: Boolean(r.readyToStream),
    state: r.status?.state || (r.readyToStream ? 'ready' : 'inprogress'),
    pctComplete: r.status?.pctComplete,
    thumbnail: r.thumbnail,
    duration: r.duration,
    playback: r.playback,
    errorReasonText: r.status?.errorReasonText,
  };
}

export async function deleteStreamVideo(uid: string): Promise<void> {
  if (!uid || !isStreamConfigured()) return;
  const { accountId, apiToken } = getStreamConfig();

  await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/${encodeURIComponent(uid)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${apiToken}`,
      },
    }
  );
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

/**
 * Generates a signed Cloudflare Stream playback token (RS256 JWT)
 * when signing keys are configured. Falls back to the raw UID otherwise.
 */
export function createSignedStreamToken(uid: string, ttlSeconds = 3600): string {
  const keyId = process.env.CLOUDFLARE_STREAM_SIGNING_KEY_ID;
  const pemBase64OrRaw = process.env.CLOUDFLARE_STREAM_SIGNING_KEY_PEM;

  if (!keyId || !pemBase64OrRaw) {
    return uid;
  }

  const pem = pemBase64OrRaw.includes('BEGIN')
    ? pemBase64OrRaw.replace(/\\n/g, '\n')
    : Buffer.from(pemBase64OrRaw, 'base64').toString('utf8');

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', kid: keyId }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: uid,
      kid: keyId,
      exp: now + ttlSeconds,
      nbf: now - 30,
      accessRules: [{ type: 'any', action: 'allow' }],
    })
  );

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  const signature = base64UrlEncode(signer.sign(pem));

  return `${signingInput}.${signature}`;
}

export function buildStreamPlaybackUrls(uid: string) {
  const subdomain = (
    process.env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN || 'videodelivery.net'
  ).replace(/^https?:\/\//, '');
  const tokenOrUid = createSignedStreamToken(uid);

  return {
    hlsUrl: `https://${subdomain}/${tokenOrUid}/manifest/video.m3u8`,
    iframeUrl: `https://${subdomain}/${tokenOrUid}/iframe`,
    thumbnailUrl: `https://${subdomain}/${tokenOrUid}/thumbnails/thumbnail.jpg?time=1s`,
  };
}
