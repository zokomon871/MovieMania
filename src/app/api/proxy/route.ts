import { NextRequest, NextResponse } from 'next/server';
import { validateExternalStreamUrl } from '@/lib/urlSecurity';

export const dynamic = 'force-dynamic';

const MAX_PLAYLIST_BYTES = 2 * 1024 * 1024; // 2 MB cap for m3u8 playlists
const MAX_SEGMENT_BYTES = 32 * 1024 * 1024; // 32 MB cap for stream segments

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get('url');
  const referrer = searchParams.get('ref');
  const userAgent = searchParams.get('ua');

  if (!targetUrl) {
    return new NextResponse('Missing url parameter', { status: 400 });
  }

  const check = await validateExternalStreamUrl(targetUrl);
  if (!check.ok) {
    return new NextResponse(`Blocked URL: ${check.reason}`, { status: 403 });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const headers: Record<string, string> = {
      'User-Agent':
        userAgent ||
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Accept: '*/*',
    };

    if (referrer) {
      try {
        const refUrl = new URL(referrer);
        if (refUrl.protocol === 'http:' || refUrl.protocol === 'https:') {
          headers.Referer = refUrl.toString();
          headers.Origin = refUrl.origin;
        }
      } catch {
        // ignore invalid referrer
      }
    }

    let response: Response;
    try {
      response = await fetch(check.url.toString(), {
        headers,
        redirect: 'follow',
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    // Re-validate final redirect destination to prevent open-redirect SSRF
    if (response.url && response.url !== check.url.toString()) {
      const finalCheck = await validateExternalStreamUrl(response.url);
      if (!finalCheck.ok) {
        return new NextResponse('Redirected to blocked destination', { status: 403 });
      }
    }

    if (!response.ok) {
      return new NextResponse(`Upstream returned ${response.status}`, {
        status: response.status,
      });
    }

    const contentLength = Number(response.headers.get('content-length') || 0);
    const contentType = response.headers.get('content-type') || 'application/vnd.apple.mpegurl';
    const isPlaylist =
      contentType.toLowerCase().includes('mpegurl') || check.url.pathname.toLowerCase().endsWith('.m3u8');

    if (isPlaylist) {
      if (contentLength > MAX_PLAYLIST_BYTES) {
        return new NextResponse('Playlist exceeds maximum size limit', { status: 413 });
      }

      const text = await response.text();
      if (text.length > MAX_PLAYLIST_BYTES) {
        return new NextResponse('Playlist exceeds maximum size limit', { status: 413 });
      }

      const baseUrl = response.url || check.url.toString();
      const proxify = (uri: string) => {
        try {
          const resolved = new URL(uri, baseUrl).toString();
          const params = new URLSearchParams({ url: resolved });
          if (referrer) params.set('ref', referrer);
          if (userAgent) params.set('ua', userAgent);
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
          'Content-Type': 'application/vnd.apple.mpegurl',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    if (contentLength > MAX_SEGMENT_BYTES) {
      return new NextResponse('Media segment exceeds maximum size limit', { status: 413 });
    }

    // Stream segment body directly instead of buffering full payload in Node memory
    return new NextResponse(response.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=60',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error: any) {
    const isTimeout = error?.name === 'AbortError';
    return new NextResponse(isTimeout ? 'Upstream request timed out' : 'Upstream proxy error', {
      status: isTimeout ? 504 : 502,
    });
  }
}
