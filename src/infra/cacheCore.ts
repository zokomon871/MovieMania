interface MemoryEntry<T> {
  value: T;
  freshUntil: number;
  staleUntil: number;
}

export interface StaleEnvelope<T> {
  value: T;
  freshUntil: number;
}

export class BoundedLruCache<T = unknown> {
  private readonly maxEntries: number;
  private readonly store = new Map<string, MemoryEntry<T>>();

  constructor(maxEntries = 300) {
    this.maxEntries = maxEntries;
  }

  getFresh(key: string, now = Date.now()): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (now > entry.staleUntil) {
      this.store.delete(key);
      return null;
    }
    if (now > entry.freshUntil) return null;

    // Refresh LRU order on active read hit
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  getStale(key: string, now = Date.now()): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (now > entry.staleUntil) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key: string, value: T, ttlSec: number, staleTtlSec = ttlSec * 6, now = Date.now()): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }

    this.store.set(key, {
      value,
      freshUntil: now + ttlSec * 1000,
      staleUntil: now + Math.max(ttlSec, staleTtlSec) * 1000,
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

export const sharedL1Cache = new BoundedLruCache<unknown>(350);
