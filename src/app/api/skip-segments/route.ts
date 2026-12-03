import { NextRequest, NextResponse } from 'next/server';
import { EMPTY_SKIP_SEGMENTS, normalizeSkipSegments } from '@/lib/skipSegments';

const IMDB_ID = /^tt\d{7,8}$/;

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const id = params.get('imdbId') || '';
  const type = params.get('type');
  if (!IMDB_ID.test(id) || (type !== 'movie' && type !== 'series')) {
    return NextResponse.json({ error: 'Invalid media ID or type' }, { status: 400 });
  }

  const query = new URLSearchParams({ imdb_id: id });
  if (type === 'movie') {
    query.set('is_movie', 'true');
  } else {
    const season = Number(params.get('season'));
    const episode = Number(params.get('episode'));
    if (!Number.isSafeInteger(season) || season < 1 || !Number.isSafeInteger(episode) || episode < 1) {
      return NextResponse.json({ error: 'Invalid season or episode' }, { status: 400 });
    }
    query.set('season', String(season));
    query.set('episode', String(episode));
  }

  try {
    const response = await fetch(`https://api.introdb.app/segments?${query}`, {
      next: { revalidate: 24 * 60 * 60 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return NextResponse.json(EMPTY_SKIP_SEGMENTS);
    return NextResponse.json(normalizeSkipSegments(await response.json()));
  } catch {
    return NextResponse.json(EMPTY_SKIP_SEGMENTS);
  }
}
