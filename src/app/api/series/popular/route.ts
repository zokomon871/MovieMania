import { NextRequest, NextResponse } from 'next/server';
import { getPopularSeries } from '@/lib/seriesService';
import { clampInt } from '@/infra/apiHelpers';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'series-popular', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  try {
    const { searchParams } = new URL(req.url);
    const page = clampInt(searchParams.get('page'), 1, 1, 100);
    const limit = clampInt(searchParams.get('limit'), 20, 1, 50);
    const series = await getPopularSeries(page, limit);
    return NextResponse.json(
      { results: series },
      { headers: { ...rl.headers, 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' } }
    );
  } catch (error) {
    return sanitizedErrorResponse(500, 'SERIES_POPULAR_ERROR', 'Unable to load popular series', error, rl.headers, {
      results: [],
    });
  }
}
