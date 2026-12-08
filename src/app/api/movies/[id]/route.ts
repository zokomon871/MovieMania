import { NextRequest, NextResponse } from 'next/server';
import { getMovieDetails } from '@/lib/tmdb';
import { sanitizeMediaId } from '@/infra/apiHelpers';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const rl = await guardApiRateLimit(req, 'movies-detail', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  const id = sanitizeMediaId(params.id);
  if (!id) {
    return NextResponse.json({ error: 'Invalid movie id', code: 'BAD_REQUEST' }, { status: 400, headers: rl.headers });
  }

  try {
    const movie = await getMovieDetails(id);
    if (!movie) {
      return NextResponse.json({ error: 'Movie not found', code: 'NOT_FOUND' }, { status: 404, headers: rl.headers });
    }
    return NextResponse.json(movie, {
      headers: { ...rl.headers, 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=1800' },
    });
  } catch (error) {
    return sanitizedErrorResponse(500, 'MOVIE_DETAIL_ERROR', 'Unable to load movie details', error, rl.headers);
  }
}
