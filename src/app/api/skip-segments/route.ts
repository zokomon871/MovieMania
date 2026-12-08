import { NextRequest, NextResponse } from 'next/server';
import { EMPTY_SKIP_SEGMENTS, normalizeSkipSegments } from '@/lib/skipSegments';
import { getCircuitBreaker } from '@/infra/circuitBreaker';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';

const IMDB_ID = /^tt\d{7,8}$/;
const introDbBreaker = getCircuitBreaker('introdb', {
  failureThreshold: 4,
  cooldownMs: 45_000,
});

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'skip-segments', RATE_LIMIT_TIERS.ENRICH);
  if (rl.response) return rl.response;

  const params = req.nextUrl.searchParams;
  const id = params.get('imdbId') || '';
  const type = params.get('type');
  if (!IMDB_ID.test(id) || (type !== 'movie' && type !== 'series')) {
    return NextResponse.json({ error: 'Invalid media ID or type' }, { status: 400, headers: rl.headers });
  }

  const query = new URLSearchParams({ imdb_id: id });
  if (type === 'movie') {
    query.set('is_movie', 'true');
  } else {
    const season = Number(params.get('season'));
    const episode = Number(params.get('episode'));
    if (!Number.isSafeInteger(season) || season < 1 || !Number.isSafeInteger(episode) || episode < 1) {
      return NextResponse.json({ error: 'Invalid season or episode' }, { status: 400, headers: rl.headers });
    }
    query.set('season', String(season));
    query.set('episode', String(episode));
  }

  try {
    const segments = await introDbBreaker.execute(async () => {
      const response = await fetch(`https://api.introdb.app/segments?${query}`, {
        next: { revalidate: 24 * 60 * 60 },
        signal: AbortSignal.timeout(4500),
      });
      if (response.status === 404) return EMPTY_SKIP_SEGMENTS;
      if (!response.ok) throw new Error(`IntroDB HTTP ${response.status}`);
      return normalizeSkipSegments(await response.json());
    });
    return NextResponse.json(segments, {
      headers: {
        ...rl.headers,
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=86400',
      },
    });
  } catch {
    return NextResponse.json(EMPTY_SKIP_SEGMENTS, { headers: rl.headers });
  }
}
