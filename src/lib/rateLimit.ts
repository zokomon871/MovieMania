import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from './redis';
import {
  RateLimitDecision,
  RateLimitTierConfig,
  buildRateLimitHeaders,
  sharedMemoryRateLimiter,
} from '@/infra/rateLimitCore';

export { RATE_LIMIT_TIERS } from '@/infra/rateLimitCore';

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'anonymous';
}

export async function checkRateLimit(
  bucket: string,
  identifier: string,
  config: RateLimitTierConfig
): Promise<RateLimitDecision> {
  const key = `rl:${bucket}:${identifier}`;
  const redis = getRedisClient();

  if (!redis) {
    return sharedMemoryRateLimiter.check(key, config);
  }

  try {
    const count = await redis.incr(key);
    let pttl = count === 1 ? -1 : await redis.pttl(key);

    if (count === 1 || pttl < 0) {
      await redis.pexpire(key, config.windowMs);
      pttl = config.windowMs;
    }

    const effectivePttl = pttl > 0 ? pttl : config.windowMs;
    const resetAt = Date.now() + effectivePttl;
    const allowed = count <= config.limit;
    const remaining = Math.max(0, config.limit - count);
    const retryAfterSec = allowed ? 0 : Math.max(1, Math.ceil(effectivePttl / 1000));

    return {
      allowed,
      limit: config.limit,
      remaining,
      resetEpochSec: Math.ceil(resetAt / 1000),
      retryAfterSec,
    };
  } catch {
    return sharedMemoryRateLimiter.check(key, config);
  }
}

export async function guardApiRateLimit(
  req: NextRequest,
  bucket: string,
  config: RateLimitTierConfig
): Promise<{ headers: Record<string, string>; response?: NextResponse }> {
  const ip = getClientIp(req);
  const decision = await checkRateLimit(bucket, ip, config);
  const headers = buildRateLimitHeaders(decision);

  if (!decision.allowed) {
    return {
      headers,
      response: NextResponse.json(
        {
          error: 'Too many requests. Please slow down and try again shortly.',
          code: 'RATE_LIMITED',
        },
        { status: 429, headers }
      ),
    };
  }

  return { headers };
}
