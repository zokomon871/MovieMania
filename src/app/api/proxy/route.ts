import { NextRequest, NextResponse } from 'next/server';
import { validateExternalStreamUrl } from '@/lib/urlSecurity';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const MAX_PLAYLIST_BYTES = 2 * 1024 * 1024;
const MAX_SEGMENT_BYTES = 32 * 1024 * 1024;
const MAX_REDIRECT_HOPS = 3;
const PROXY_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

async function fetchWithValidatedRedirects(
  initialUrl: URL,
  headers: Record<string, string>,
  signal: AbortSignal
): Promise<{ ok: true; response: Response; finalUrl: string } | { ok: false; status: number; reason: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
    const response = await fetch(currentUrl.toString(), {
      headers,
      redirect: 'manual',
      signal,
    });

    if (!REDIRECT_STATUSES.has(response.status)) {
      return { ok: true, response, finalUrl: currentUrl.toString() };
    }

    const location = response.headers.get('location');
    if (!location) {
      return { ok: false, status: 502, reason: 'Upstream returned empty redirect location' };
    }

    let nextRawUrl: string;
    try {
      nextRawUrl = new URL(location, currentUrl).toString();
    } catch {
      return { ok: false, status: 502, reason: 'Upstream returned invalid redirect location' };
    }

    const nextCheck = await validateExternalStreamUrl(nextRawUrl);
    if (!nextCheck.ok) {
      return { ok: false, status: 403, reason: 'Redirected to blocked destination' };
    }

    currentUrl = nextCheck.url;
  }

  return { ok: false, status: 502, reason: 'Too many upstream redirects' };
}

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'hls-proxy', RATE_LIMIT_TIERS.PROXY);
  if (rl.response) return rl.response;

  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get('url');
  const referrer = searchParams.get('ref');

  if (!targetUrl) {
    return new NextResponse('Missing url parameter', { status: 400, headers: rl.headers });
  }

  const check = await validateExternalStreamUrl(targetUrl);
  if (!check.ok) {
    return new NextResponse(`Blocked URL: ${check.reason}`, { status: 403, headers: rl.headers });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const headers: Record<string, string> = {
      'User-Agent': PROXY_USER_AGENT,
      Accept: '*/*',
    };

    if (referrer) {
      const refCheck = await validateExternalStreamUrl(referrer);
      if (refCheck.ok) {
        headers.Referer = refCheck.url.toString();
        headers.Origin = refCheck.url.origin;
      }
    }

    let fetched: Awaited<ReturnType<typeof fetchWithValidatedRedirects>>;
    try {
      fetched = await fetchWithValidatedRedirects(check.url, headers, controller.signal);
    } finally {
      clearTimeout(timeout);
    }

    if (!fetched.ok) {
      return new NextResponse(fetched.reason, { status: fetched.status, headers: rl.headers });
    }

    const { response, finalUrl } = fetched;
    if (!response.ok) {
      return new NextResponse(`Upstream returned ${response.status}`, {
        status: response.status,
        headers: rl.headers,
      });
    }

    const contentLength = Number(response.headers.get('content-length') || 0);
    const contentType = response.headers.get('content-type') || 'application/vnd.apple.mpegurl';
    const isPlaylist =
      contentType.toLowerCase().includes('mpegurl') || check.url.pathname.toLowerCase().endsWith('.m3u8');

    if (isPlaylist) {
      if (contentLength > MAX_PLAYLIST_BYTES) {
        return new NextResponse('Playlist exceeds maximum size limit', { status: 413, headers: rl.headers });
      }

      const text = await response.text();
      if (text.length > MAX_PLAYLIST_BYTES) {
        return new NextResponse('Playlist exceeds maximum size limit', { status: 413, headers: rl.headers });
      }

      const proxify = (uri: string) => {
        try {
          const resolved = new URL(uri, finalUrl).toString();
          const params = new URLSearchParams({ url: resolved });
          if (referrer && headers.Referer) params.set('ref', headers.Referer);
          return `/api/proxy?${params.toString()}`;
        } catch {
          return uri;
        }
      };

      const rewritten = text.split('\n').map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return line;
        if (trimmed.startsWith('#')) {
          return line.replace(/URI="([^"]+)"/g, (_, uri) => `URI="${proxify(uri)}"`);
        }
        return proxify(trimmed);
      });

      return new NextResponse(rewritten.join('\n'), {
        status: 200,
        headers: {
          ...rl.headers,
          'Content-Type': 'application/vnd.apple.mpegurl',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    if (contentLength > MAX_SEGMENT_BYTES) {
      return new NextResponse('Media segment exceeds maximum size limit', { status: 413, headers: rl.headers });
    }

    return new NextResponse(response.body, {
      status: 200,
      headers: {
        ...rl.headers,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=60',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error: any) {
    const isTimeout = error?.name === 'AbortError';
    return new NextResponse(isTimeout ? 'Upstream request timed out' : 'Upstream proxy error', {
      status: isTimeout ? 504 : 502,
      headers: rl.headers,
    });
  }
}
