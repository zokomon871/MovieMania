import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CircuitBreaker, CircuitOpenError } from '../src/infra/circuitBreaker.ts';
import { MemoryRateLimiter, buildRateLimitHeaders } from '../src/infra/rateLimitCore.ts';
import { BoundedLruCache } from '../src/infra/cacheCore.ts';
import {
  clampFloat,
  clampInt,
  parseCatalogSortBy,
  sanitizeGenreFilter,
  sanitizeMediaId,
  sanitizeSearchQuery,
} from '../src/infra/apiHelpers.ts';

describe('CircuitBreaker state machine', () => {
  it('opens after consecutive failures and transitions through HALF_OPEN to CLOSED cleanly', async () => {
    let now = 100;
    const breaker = new CircuitBreaker({
      name: 'test-upstream',
      failureThreshold: 3,
      cooldownMs: 1000,
      probeSuccessThreshold: 2,
      nowFn: () => now,
    });

    assert.equal(breaker.getState(), 'CLOSED');
    breaker.recordFailure();
    now = 200;
    breaker.recordFailure();
    assert.equal(breaker.getState(), 'CLOSED');

    now = 300;
    breaker.recordFailure();
    now = 350;
    assert.equal(breaker.getState(), 'OPEN');
    assert.equal(breaker.canAttempt(), false);

    // Falls back immediately while OPEN without invoking action
    let actionCalled = false;
    const fallbackVal = await breaker.execute(
      async () => {
        actionCalled = true;
        return 'live';
      },
      () => 'db-fallback'
    );
    assert.equal(actionCalled, false);
    assert.equal(fallbackVal, 'db-fallback');

    await assert.rejects(() => breaker.execute(async () => 'x'), CircuitOpenError);

    // Advances to HALF_OPEN once cooldown elapses
    now = 1301;
    assert.equal(breaker.getState(), 'HALF_OPEN');
    breaker.recordSuccess();
    assert.equal(breaker.getState(), 'HALF_OPEN');
    breaker.recordSuccess();
    assert.equal(breaker.getState(), 'CLOSED');
  });
});

describe('MemoryRateLimiter & header builder', () => {
  it('enforces window limits and emits standard rate-limit headers', () => {
    const limiter = new MemoryRateLimiter();
    const config = { limit: 2, windowMs: 10_000 };

    const r1 = limiter.check('ip-1', config, 1000);
    assert.equal(r1.allowed, true);
    assert.equal(r1.remaining, 1);

    const r2 = limiter.check('ip-1', config, 2000);
    assert.equal(r2.allowed, true);
    assert.equal(r2.remaining, 0);

    const r3 = limiter.check('ip-1', config, 3000);
    assert.equal(r3.allowed, false);
    assert.equal(r3.retryAfterSec, 8);
    const headers = buildRateLimitHeaders(r3);
    assert.equal(headers['X-RateLimit-Limit'], '2');
    assert.equal(headers['X-RateLimit-Remaining'], '0');
    assert.equal(headers['Retry-After'], '8');

    // Resets once window expires
    const r4 = limiter.check('ip-1', config, 11_000);
    assert.equal(r4.allowed, true);
    assert.equal(r4.remaining, 1);
  });
});

describe('BoundedLruCache TTL & eviction', () => {
  it('handles fresh, stale, expired, and LRU eviction bounds', () => {
    const cache = new BoundedLruCache<string>(2);
    cache.set('a', 'A', 10, 30, 1000);
    cache.set('b', 'B', 10, 30, 1000);

    // Touch 'a' so 'b' becomes least-recently-used
    assert.equal(cache.getFresh('a', 2000), 'A');
    cache.set('c', 'C', 10, 30, 2000);

    assert.equal(cache.getFresh('b', 2500), null);
    assert.equal(cache.getFresh('a', 2500), 'A');

    // Past fresh TTL (11s > 10s), inside stale window (30s)
    assert.equal(cache.getFresh('a', 12_000), null);
    assert.equal(cache.getStale('a', 12_000), 'A');

    // Past stale TTL (35s > 30s)
    assert.equal(cache.getStale('a', 35_000), null);
  });
});

describe('API parameter sanitizers', () => {
  it('clamps bounds and strips unsafe query values', () => {
    assert.equal(clampInt('999', 1, 1, 50), 50);
    assert.equal(clampInt('NaN', 5, 1, 50), 5);
    assert.equal(clampFloat('12.5', 0, 0, 10), 10);
    assert.equal(sanitizeGenreFilter('All'), '');
    assert.equal(sanitizeGenreFilter('Sci-Fi<script>'), 'Sci-Fiscript');
    assert.equal(sanitizeSearchQuery('  dune\x00   part 2  ', 50), 'dune part 2');
    assert.equal(parseCatalogSortBy('year'), 'year');
    assert.equal(parseCatalogSortBy('invalid'), 'rating');
    assert.equal(sanitizeMediaId('tt15239678'), 'tt15239678');
    assert.equal(sanitizeMediaId('../etc/passwd'), null);
  });
});
