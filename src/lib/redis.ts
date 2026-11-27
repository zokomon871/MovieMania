import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6389';
const RECONNECT_COOLDOWN_MS = 60_000;

let redisClient: Redis | null = null;
let disabledUntil = 0;

export function getRedisClient(): Redis | null {
  if (Date.now() < disabledUntil) return null;

  if (!redisClient) {
    try {
      redisClient = new Redis(redisUrl, {
        maxRetriesPerRequest: 1,
        lazyConnect: true,
        retryStrategy(times) {
          if (times > 3) {
            disabledUntil = Date.now() + RECONNECT_COOLDOWN_MS;
            return null;
          }
          return Math.min(times * 100, 1000);
        },
      });

      redisClient.on('error', () => {
        disabledUntil = Date.now() + RECONNECT_COOLDOWN_MS;
      });

      redisClient.on('connect', () => {
        disabledUntil = 0;
      });
    } catch {
      disabledUntil = Date.now() + RECONNECT_COOLDOWN_MS;
      return null;
    }
  }
  return redisClient;
}

export async function getCachedJson<T>(key: string): Promise<T | null> {
  const redis = getRedisClient();
  if (!redis) return null;
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function setCachedJson(key: string, data: unknown, ttlSeconds = 18000): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;
  try {
    await redis.setex(key, ttlSeconds, JSON.stringify(data));
  } catch {
    // fallback gracefully
  }
}

export async function invalidateCachePattern(pattern: string): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;
  try {
    let cursor = '0';
    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 200);
      cursor = nextCursor;
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== '0');
  } catch (err) {
    console.warn(`[Redis] Invalidate error for ${pattern}:`, err);
  }
}
