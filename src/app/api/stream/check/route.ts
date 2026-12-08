import { NextRequest, NextResponse } from 'next/server';
import { getMovieStreamUrls, getSeriesStreamUrls, VODServer } from '@/lib/mediaUtils';
import { clampInt, sanitizeMediaId } from '@/infra/apiHelpers';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { loadWithMultiTierCache } from '@/lib/multiTierCache';

export const dynamic = 'force-dynamic';

const SERVERS: VODServer[] = [
  'modiplay',
  'iqsmart',
  'vidsrc',
  'vidlink',
  'cinesrc',
  'hdplay4u',
  'vidout',
];

export type ProbeStatusLabel = 'ok' | 'challenged' | 'offline';

interface ServerProbeResult {
  ok: boolean;
  status: number;
  statusLabel: ProbeStatusLabel;
  latency: number;
}

async function probeUrlUncached(url: string, timeoutMs = 2800): Promise<ServerProbeResult> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: controller.signal,
      cache: 'no-store',
    });

    clearTimeout(timeout);
    const latency = Date.now() - start;

    if (res.ok || (res.status >= 200 && res.status < 400)) {
      return { ok: true, status: res.status, statusLabel: 'ok', latency };
    }

    // Cloudflare/WAF 403 or rate-limit 429 are flagged distinctly as challenged (NOT ok: true)
    // so verified 2xx mirrors win auto-routing while still letting browsers fall back manually.
    if (res.status === 403 || res.status === 429) {
      return { ok: false, status: res.status, statusLabel: 'challenged', latency };
    }

    return { ok: false, status: res.status, statusLabel: 'offline', latency };
  } catch {
    return {
      ok: false,
      status: 0,
      statusLabel: 'offline',
      latency: Date.now() - start,
    };
  }
}

async function probeUrl(url: string): Promise<ServerProbeResult> {
  return loadWithMultiTierCache<ServerProbeResult>({
    key: `probe:v2:${url}`,
    ttlSec: 60,
    staleTtlSec: 120,
    loader: () => probeUrlUncached(url),
    isUsable: (res) => Boolean(res && typeof res.status === 'number'),
  }).catch(() => probeUrlUncached(url));
}

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'stream-check', RATE_LIMIT_TIERS.STREAM_CHECK);
  if (rl.response) return rl.response;

  const { searchParams } = new URL(req.url);
  const rawId = searchParams.get('id');
  const id = sanitizeMediaId(rawId);
  const type = searchParams.get('type') === 'series' ? 'series' : 'movie';
  const season = clampInt(searchParams.get('season'), 1, 1, 100);
  const episode = clampInt(searchParams.get('episode'), 1, 1, 2000);
  const rawTmdb = searchParams.get('tmdbId');
  const tmdbId = rawTmdb ? sanitizeMediaId(rawTmdb) ?? undefined : undefined;

  if (!id) {
    return NextResponse.json(
      { error: 'Invalid or missing media id', code: 'BAD_REQUEST' },
      { status: 400, headers: rl.headers }
    );
  }

  const urls =
    type === 'series'
      ? getSeriesStreamUrls(id, season, episode, tmdbId)
      : getMovieStreamUrls(id, tmdbId);

  const results = await Promise.all(
    SERVERS.map(async (serverKey) => {
      const url = urls[serverKey];
      const probe = await probeUrl(url);
      return {
        server: serverKey,
        url,
        ...probe,
      };
    })
  );

  // Prefer verified 2xx/3xx mirrors by latency; only consider WAF-challenged mirrors if zero verified exist
  const verified = results.filter((r) => r.statusLabel === 'ok').sort((a, b) => a.latency - b.latency);
  const challenged = results
    .filter((r) => r.statusLabel === 'challenged')
    .sort((a, b) => a.latency - b.latency);

  const bestServer: VODServer =
    verified[0]?.server ?? challenged[0]?.server ?? 'modiplay';

  return NextResponse.json(
    {
      bestServer,
      results,
      urls,
      timestamp: Date.now(),
    },
    { headers: rl.headers }
  );
}
