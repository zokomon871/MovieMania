import { NextRequest, NextResponse } from 'next/server';
import { getCachedJson, setCachedJson } from '@/lib/redis';
import { getCircuitBreaker } from '@/infra/circuitBreaker';
import { sanitizeSearchQuery } from '@/infra/apiHelpers';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const wikipediaBreaker = getCircuitBreaker('wikipedia', {
  failureThreshold: 4,
  cooldownMs: 45_000,
});

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'cast-image', RATE_LIMIT_TIERS.ENRICH);
  if (rl.response) return rl.response;

  const { searchParams } = new URL(req.url);
  const name = sanitizeSearchQuery(searchParams.get('name'), 80);

  if (!name || name.length < 2) {
    return NextResponse.json({ url: null }, { status: 400, headers: rl.headers });
  }

  const cacheKey = `actor:img:${name.toLowerCase()}`;
  const cachedUrl = await getCachedJson<string>(cacheKey);
  if (cachedUrl !== null && cachedUrl !== undefined) {
    return NextResponse.json({ url: cachedUrl || null }, { headers: rl.headers });
  }

  try {
    const imageUrl = await wikipediaBreaker.execute<string | null>(async () => {
      const formattedName = encodeURIComponent(name.replace(/ /g, '_'));
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${formattedName}`, {
        headers: {
          'User-Agent': 'MovieMania/2.0 (https://github.com/MovieMania)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4000),
      });

      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Wikipedia HTTP ${res.status}`);
      const data = await res.json();
      return typeof data?.thumbnail?.source === 'string' ? data.thumbnail.source : null;
    });

    await setCachedJson(cacheKey, imageUrl || '', imageUrl ? 604800 : 86400);
    return NextResponse.json({ url: imageUrl }, { headers: rl.headers });
  } catch (err: any) {
    console.warn(`[Cast API] Failed to fetch photo for "${name}":`, err?.message || err);
    return NextResponse.json({ url: null }, { headers: rl.headers });
  }
}
