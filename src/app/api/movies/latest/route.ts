import { NextRequest, NextResponse } from 'next/server';
import { getLatestMovies } from '@/lib/tmdb';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'movies-latest', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  try {
    const results = await getLatestMovies();
    return NextResponse.json(
      { results },
      {
        headers: {
          ...rl.headers,
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900',
        },
      }
    );
  } catch (error) {
    return sanitizedErrorResponse(500, 'MOVIES_LATEST_ERROR', 'Unable to load latest movies', error, rl.headers, {
      results: [],
    });
  }
}
