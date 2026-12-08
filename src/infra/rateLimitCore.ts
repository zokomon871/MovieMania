export interface RateLimitTierConfig {
  limit: number;
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetEpochSec: number;
  retryAfterSec: number;
}

export const RATE_LIMIT_TIERS = {
  PROXY: { limit: 120, windowMs: 60_000 },
  STREAM_CHECK: { limit: 15, windowMs: 60_000 },
  SYNC: { limit: 5, windowMs: 60_000 },
  ENRICH: { limit: 50, windowMs: 60_000 },
  CATALOG: { limit: 90, windowMs: 60_000 },
} as const satisfies Record<string, RateLimitTierConfig>;

const MAX_MEMORY_RATE_KEYS = 5000;

interface MemoryWindowEntry {
  count: number;
  resetAt: number;
}

export class MemoryRateLimiter {
  private readonly store = new Map<string, MemoryWindowEntry>();

  check(key: string, config: RateLimitTierConfig, now = Date.now()): RateLimitDecision {
    const existing = this.store.get(key);
    if (!existing || now >= existing.resetAt) {
      this.pruneIfNeeded(now);
      const resetAt = now + config.windowMs;
      this.store.set(key, { count: 1, resetAt });
      return {
        allowed: true,
        limit: config.limit,
        remaining: Math.max(0, config.limit - 1),
        resetEpochSec: Math.ceil(resetAt / 1000),
        retryAfterSec: 0,
      };
    }

    existing.count += 1;
    const allowed = existing.count <= config.limit;
    const remaining = Math.max(0, config.limit - existing.count);
    const retryAfterSec = allowed ? 0 : Math.max(1, Math.ceil((existing.resetAt - now) / 1000));

    return {
      allowed,
      limit: config.limit,
      remaining,
      resetEpochSec: Math.ceil(existing.resetAt / 1000),
      retryAfterSec,
    };
  }

  clear(): void {
    this.store.clear();
  }

  private pruneIfNeeded(now: number): void {
    if (this.store.size < MAX_MEMORY_RATE_KEYS) return;

    this.store.forEach((entry, entryKey) => {
      if (now >= entry.resetAt) {
        this.store.delete(entryKey);
      }
    });

    while (this.store.size >= MAX_MEMORY_RATE_KEYS) {
      const oldestKey = this.store.keys().next().value;
      if (!oldestKey) break;
      this.store.delete(oldestKey);
    }
  }
}

export const sharedMemoryRateLimiter = new MemoryRateLimiter();

export function buildRateLimitHeaders(decision: RateLimitDecision): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(decision.limit),
    'X-RateLimit-Remaining': String(decision.remaining),
    'X-RateLimit-Reset': String(decision.resetEpochSec),
  };
  if (!decision.allowed && decision.retryAfterSec > 0) {
    headers['Retry-After'] = String(decision.retryAfterSec);
  }
  return headers;
}
