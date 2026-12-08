import { NextRequest, NextResponse } from 'next/server';
import { fetchChannelsService } from '@/lib/channelService';
import { clampInt, sanitizeSearchQuery } from '@/infra/apiHelpers';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'channels-list', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  try {
    const { searchParams } = new URL(req.url);
    const result = await fetchChannelsService({
      search: sanitizeSearchQuery(searchParams.get('search'), 80),
      category: sanitizeSearchQuery(searchParams.get('category'), 48),
      country: sanitizeSearchQuery(searchParams.get('country'), 12),
      favorites: sanitizeSearchQuery(searchParams.get('favorites'), 800),
      page: clampInt(searchParams.get('page'), 1, 1, 500),
      limit: clampInt(searchParams.get('limit'), 36, 1, 100),
    });

    return NextResponse.json(result, {
      headers: { ...rl.headers, 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
    });
  } catch (error) {
    return sanitizedErrorResponse(
      500,
      'CHANNELS_LIST_ERROR',
      'Unable to load live channels right now',
      error,
      rl.headers,
      { channels: [], total: 0, page: 1, limit: 36, totalPages: 1, hasMore: false }
    );
  }
}
