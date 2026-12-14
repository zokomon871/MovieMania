import { NextRequest, NextResponse } from 'next/server';
import { searchMovies } from '@/lib/tmdb';
import {
  clampFloat,
  clampInt,
  parseCatalogSortBy,
  sanitizeGenreFilter,
  sanitizeSearchQuery,
} from '@/infra/apiHelpers';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'movies-search', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  try {
    const { searchParams } = new URL(req.url);
    const query = sanitizeSearchQuery(searchParams.get('query'));
    const genre = sanitizeGenreFilter(searchParams.get('genre'));
    const sortBy = parseCatalogSortBy(searchParams.get('sortBy'));
    const minRating = clampFloat(searchParams.get('minRating'), 0, 0, 10);
    const page = clampInt(searchParams.get('page'), 1, 1, 50);

    const movies = await searchMovies(query, genre, sortBy, minRating, page);
    const expectedPageSize = !query && !genre ? 20 : 24;
    const hasMore = page < 50 && movies.length >= expectedPageSize;
    return NextResponse.json(
      { results: movies, page, hasMore },
      { headers: { ...rl.headers, 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' } }
    );
  } catch (error) {
    return sanitizedErrorResponse(500, 'MOVIES_SEARCH_ERROR', 'Unable to search movies right now', error, rl.headers, {
      results: [],
    });
  }
}
