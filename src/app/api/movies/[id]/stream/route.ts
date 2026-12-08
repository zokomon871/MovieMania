import { NextRequest, NextResponse } from 'next/server';
import { getMovieStreamUrls } from '@/lib/mediaUtils';
import { getMovieByIdFromDb } from '@/lib/movieService';
import { sanitizeMediaId } from '@/infra/apiHelpers';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const rl = await guardApiRateLimit(req, 'movies-stream', RATE_LIMIT_TIERS.STREAM_CHECK);
  if (rl.response) return rl.response;

  const id = sanitizeMediaId(params.id);
  if (!id) {
    return NextResponse.json({ error: 'Invalid movie id', code: 'BAD_REQUEST' }, { status: 400, headers: rl.headers });
  }

  try {
    const movie = await getMovieByIdFromDb(id);
    const urls = getMovieStreamUrls(id, movie?.tmdbId);
    return NextResponse.json({ url: urls.vidsrc, sources: urls }, { headers: rl.headers });
  } catch (error) {
    return sanitizedErrorResponse(500, 'STREAM_RESOLVE_ERROR', 'Unable to resolve stream sources', error, rl.headers);
  }
}
