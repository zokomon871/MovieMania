import { getCachedJson, setCachedJson } from './redis';
import { StaleEnvelope, sharedL1Cache } from '@/infra/cacheCore';

const inFlightLoads = new Map<string, Promise<unknown>>();

export interface MultiTierLoadOptions<T> {
  key: string;
  ttlSec: number;
  staleTtlSec?: number;
  loader: () => Promise<T>;
  fallback?: () => Promise<T>;
  isUsable?: (val: T) => boolean;
}

export async function loadWithMultiTierCache<T>(options: MultiTierLoadOptions<T>): Promise<T> {
  const {
    key,
    ttlSec,
    staleTtlSec = ttlSec * 8,
    loader,
    fallback,
    isUsable = () => true,
  } = options;

  const l1Hit = sharedL1Cache.getFresh(key) as T | null;
  if (l1Hit !== null && isUsable(l1Hit)) {
    return l1Hit;
  }

  const l2Envelope = await getCachedJson<StaleEnvelope<T>>(key);
  const now = Date.now();
  if (l2Envelope && l2Envelope.value !== undefined && now <= l2Envelope.freshUntil && isUsable(l2Envelope.value)) {
    const remainingSec = Math.max(10, Math.ceil((l2Envelope.freshUntil - now) / 1000));
    sharedL1Cache.set(key, l2Envelope.value, remainingSec, staleTtlSec);
    return l2Envelope.value;
  }

  const existingLoad = inFlightLoads.get(key) as Promise<T> | undefined;
  if (existingLoad) {
    return existingLoad;
  }

  const loadPromise = (async () => {
    try {
      const loaded = await loader();
      if (isUsable(loaded)) {
        sharedL1Cache.set(key, loaded, ttlSec, staleTtlSec);
        await setCachedJson(
          key,
          { value: loaded, freshUntil: Date.now() + ttlSec * 1000 } satisfies StaleEnvelope<T>,
          staleTtlSec
        );
        return loaded;
      }

      if (fallback) {
        const fb = await fallback();
        if (isUsable(fb)) {
          sharedL1Cache.set(key, fb, Math.min(ttlSec, 60), staleTtlSec);
          return fb;
        }
      }

      if (l2Envelope?.value !== undefined && isUsable(l2Envelope.value)) {
        return l2Envelope.value;
      }

      const l1Stale = sharedL1Cache.getStale(key) as T | null;
      if (l1Stale !== null && isUsable(l1Stale)) {
        return l1Stale;
      }

      return loaded;
    } catch {
      if (l2Envelope?.value !== undefined && isUsable(l2Envelope.value)) {
        sharedL1Cache.set(key, l2Envelope.value, 30, staleTtlSec);
        return l2Envelope.value;
      }

      const l1Stale = sharedL1Cache.getStale(key) as T | null;
      if (l1Stale !== null && isUsable(l1Stale)) {
        return l1Stale;
      }

      if (fallback) {
        try {
          return await fallback();
        } catch {
          // fall through
        }
      }

      throw new Error(`Cache load and fallback failed for key: ${key}`);
    } finally {
      inFlightLoads.delete(key);
    }
  })();

  inFlightLoads.set(key, loadPromise);
  return loadPromise;
}
