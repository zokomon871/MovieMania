import { NextRequest, NextResponse } from 'next/server';
import { fetchCategoriesService } from '@/lib/channelService';
import { sanitizeSearchQuery } from '@/infra/apiHelpers';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'categories-list', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  try {
    const { searchParams } = new URL(req.url);
    const rawCountry = sanitizeSearchQuery(searchParams.get('country'), 12);
    const categories = await fetchCategoriesService(rawCountry || undefined);
    return NextResponse.json(
      { categories },
      { headers: { ...rl.headers, 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' } }
    );
  } catch (error) {
    return sanitizedErrorResponse(500, 'CATEGORIES_ERROR', 'Unable to load channel categories', error, rl.headers, {
      categories: [],
    });
  }
}
