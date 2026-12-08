import { NextRequest, NextResponse } from 'next/server';
import { fetchCountriesService } from '@/lib/channelService';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'countries-list', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  try {
    const countries = await fetchCountriesService();
    return NextResponse.json(
      { countries },
      { headers: { ...rl.headers, 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' } }
    );
  } catch (error) {
    return sanitizedErrorResponse(500, 'COUNTRIES_ERROR', 'Unable to load countries list', error, rl.headers, {
      countries: [],
    });
  }
}
