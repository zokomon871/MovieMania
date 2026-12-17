import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { recentPopular, filterUpcomingReleases } from '../src/lib/freshCatalog.ts';

describe('recent popular catalog', () => {
  it('keeps source popularity order while excluding old and future releases', () => {
    const year = new Date().getUTCFullYear();
    const items = [
      { id: 'recent-a', releaseInfo: String(year) },
      { id: 'old', releaseInfo: String(year - 5) },
      { id: 'recent-b', year: year - 1 },
      { id: 'future', year: year + 1 },
    ];
    assert.deepEqual(recentPopular(items).map((item) => item.id), ['recent-a', 'recent-b']);
    assert.deepEqual(recentPopular(items, 1).map((item) => item.id), ['recent-a']);
  });

  it('filters strictly future upcoming releases without duplicates', () => {
    const year = new Date().getUTCFullYear();
    const items = [
      { id: 'current', releaseInfo: String(year) },
      { id: 'next-a', year: year + 1 },
      { id: 'next-a', year: year + 1 },
      { id: 'next-b', releaseInfo: String(year + 2) },
    ];
    assert.deepEqual(filterUpcomingReleases(items).map((item) => item.id), ['next-a', 'next-b']);
  });
});
