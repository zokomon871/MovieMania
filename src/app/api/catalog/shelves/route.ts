import { NextRequest, NextResponse } from 'next/server';
import { getMovieGenreShelves, getSeriesGenreShelves } from '@/lib/catalogShelves';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'catalog-shelves', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get('kind') === 'series' ? 'series' : 'movie';

  try {
    const shelves = kind === 'series' ? await getSeriesGenreShelves() : await getMovieGenreShelves();
    return NextResponse.json(
      { kind, shelves },
      {
        headers: {
          ...rl.headers,
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900',
        },
      }
    );
  } catch (err) {
    return sanitizedErrorResponse(500, 'SHELVES_UNAVAILABLE', 'Unable to load catalog shelves', err, rl.headers, {
      kind,
      shelves: [],
    });
  }
}
