import { NextRequest, NextResponse } from 'next/server';
import { getTrendingSeries } from '@/lib/seriesService';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'series-trending', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  try {
    const series = await getTrendingSeries(20);
    return NextResponse.json(
      { results: series },
      { headers: { ...rl.headers, 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' } }
    );
  } catch (error) {
    return sanitizedErrorResponse(500, 'SERIES_TRENDING_ERROR', 'Unable to load trending series', error, rl.headers, {
      results: [],
    });
  }
}
