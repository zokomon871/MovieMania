import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatRating,
  formatYear,
  getImageUrl,
  getMovieStreamUrls,
  getSeriesStreamUrls,
  FALLBACK_POSTER,
} from '../src/lib/mediaUtils.ts';

describe('mediaUtils formatting and stream URLs', () => {
  it('formats ratings and years cleanly', () => {
    assert.equal(formatRating(8.567), '8.6');
    assert.equal(formatRating('7'), '7.0');
    assert.equal(formatRating(0), 'NR');
    assert.equal(formatRating(null), 'NR');
    assert.equal(formatYear('2024-03-01'), '2024');
    assert.equal(formatYear(''), 'N/A');
  });

  it('resolves poster paths and fallbacks safely', () => {
    assert.equal(getImageUrl(null), FALLBACK_POSTER);
    assert.equal(getImageUrl('/media/dune-part-two-poster.jpg'), '/media/dune-part-two-poster.jpg');
    assert.equal(getImageUrl('https://example.com/p.jpg'), 'https://example.com/p.jpg');
    assert.equal(getImageUrl('/abc.jpg', 'w500'), 'https://image.tmdb.org/t/p/w500/abc.jpg');
  });

  it('falls back away from numeric-only modiplay when only IMDb ID exists', () => {
    const urls = getMovieStreamUrls('tt15239678');
    assert.match(urls.modiplay, /streams\.iqsmartgames\.com/);
    const withTmdb = getMovieStreamUrls('tt15239678', 693134);
    assert.match(withTmdb.modiplay, /id=693134/);

    const seriesUrls = getSeriesStreamUrls('tt0903747', 2, 5, 1396);
    assert.match(seriesUrls.modiplay, /id=1396&s=2&e=5/);
    assert.equal(seriesUrls.hdplay4u, 'https://hdplay4u.tv/series/tt0903747/s-02/ep-05?embed=1');
    assert.equal(seriesUrls.vidout, 'https://vidout.pages.dev/tv/tt0903747/s2/e5');

    const movieMulti = getMovieStreamUrls('tt15239678', 693134);
    assert.equal(movieMulti.hdplay4u, 'https://hdplay4u.tv/watch/tt15239678?embed=1');
    assert.equal(movieMulti.vidout, 'https://vidout.pages.dev/movie/tt15239678');

    const numericOnly = getMovieStreamUrls(801688);
    assert.equal(numericOnly.hdplay4u, 'https://hdplay4u.tv/watch/tmdb-801688?embed=1');
  });
});
