import { getRedisClient, isRedisConfigured } from '@/lib/redis';

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

async function upstashIncr(key: string, windowSeconds: number): Promise<number> {
  if (!isRedisConfigured()) {
    const now = Date.now();
    const existing = memoryBuckets.get(key);
    if (!existing || existing.resetAt <= now) {
      memoryBuckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
      return 1;
    }
    existing.count += 1;
    return existing.count;
  }

  const redis = getRedisClient();
  const count = await redis.incr(key);

  if (count === 1) {
    await redis.expire(key, windowSeconds + 60);
  }

  return count;
}

export async function enforceRateLimit(params: {
  namespace: string;
  identifier: string;
  maxRequests: number;
  windowSeconds: number;
}): Promise<{ allowed: boolean; remaining: number }> {
  const bucket = Math.floor(Date.now() / (params.windowSeconds * 1000));
  const key = `ratelimit:${params.namespace}:${params.identifier}:${bucket}`;
  const count = await upstashIncr(key, params.windowSeconds);

  return {
    allowed: count <= params.maxRequests,
    remaining: Math.max(0, params.maxRequests - count),
  };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return headers.get('cf-connecting-ip') || headers.get('x-real-ip') || 'unknown';
}
