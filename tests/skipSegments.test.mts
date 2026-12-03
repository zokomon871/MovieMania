import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getSkipAction, normalizeSkipSegments } from '../src/lib/skipSegments.ts';

describe('skip segments', () => {
  it('normalizes IntroDB data and discards invalid ranges', () => {
    const segments = normalizeSkipSegments({
      intro: { start_sec: 70, end_sec: 95 },
      recap: { start_sec: 0, end_sec: -4 },
      outro: { start_sec: 2400, end_sec: 2450 },
      post_credits: { start_sec: 2460, end_sec: 2500 },
    });
    assert.deepEqual(segments.intro, { start: 70, end: 95 });
    assert.equal(segments.recap, null);
    assert.deepEqual(segments.outro, { start: 2400, end: 2450 });
  });

  it('offers intro and outro actions at the right times', () => {
    const segments = normalizeSkipSegments({
      intro: { start_sec: 70, end_sec: 95 },
      outro: { start_sec: 2400, end_sec: 2450 },
    });
    assert.deepEqual(getSkipAction(segments, 'series', 75, 2500, true), { label: 'Skip Intro', target: 95 });
    assert.equal(getSkipAction(segments, 'series', 100, 2500, true), null);
    assert.deepEqual(getSkipAction(segments, 'series', 2410, 2500, true), { label: 'Next Episode', target: 'next' });
    assert.deepEqual(getSkipAction(segments, 'series', 2410, 2500, false), { label: 'Skip Outro', target: 2450 });
  });

  it('skips movie credits to a post-credits scene when present', () => {
    const segments = normalizeSkipSegments({
      outro: { start_sec: 6000, end_sec: 6200 },
      post_credits: { start_sec: 6150, end_sec: 6180 },
    });
    assert.deepEqual(getSkipAction(segments, 'movie', 6010, 6300, false), { label: 'Skip Credits', target: 6150 });
  });
});
