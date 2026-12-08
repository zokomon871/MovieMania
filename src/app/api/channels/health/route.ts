import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { checkChannelHealth, checkStreamHealth } from '@/lib/streamHealth';
import { getChannelsCollection } from '@/lib/mongodb';
import { invalidateCachePattern } from '@/lib/redis';
import { validateExternalStreamUrl } from '@/lib/urlSecurity';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'channels-health-get', RATE_LIMIT_TIERS.STREAM_CHECK);
  if (rl.response) return rl.response;

  const { searchParams } = new URL(req.url);
  const streamUrl = searchParams.get('url');

  if (!streamUrl) {
    return NextResponse.json({ error: 'Missing stream url parameter' }, { status: 400, headers: rl.headers });
  }

  const check = await validateExternalStreamUrl(streamUrl);
  if (!check.ok) {
    return NextResponse.json({ online: false, error: check.reason }, { status: 403, headers: rl.headers });
  }

  const result = await checkStreamHealth(check.url.toString(), 3000);
  return NextResponse.json(result, { headers: rl.headers });
}

export async function POST(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'channels-health-post', RATE_LIMIT_TIERS.STREAM_CHECK);
  if (rl.response) return rl.response;

  try {
    const body = await req.json();
    const channelId = typeof body?.channelId === 'string' ? body.channelId.trim() : '';

    if (!channelId || channelId.length > 120) {
      return NextResponse.json({ error: 'Invalid channelId' }, { status: 400, headers: rl.headers });
    }

    const col = await getChannelsCollection();
    const channel = await col.findOne({ id: channelId });
    if (!channel) {
      return NextResponse.json({ error: 'Channel not found' }, { status: 404, headers: rl.headers });
    }

    // Verify stream status server-side before mutating channel health in MongoDB
    const verified = await checkChannelHealth(channel, 3000);
    await col.updateOne(
      { id: channelId },
      { $set: { online: verified.online, last_checked: new Date() } }
    );

    try {
      await invalidateCachePattern('channels:*');
      revalidateTag('channels');
    } catch {
      // ignore cache invalidation warnings
    }

    return NextResponse.json({ success: true, channelId, online: verified.online }, { headers: rl.headers });
  } catch (err) {
    return sanitizedErrorResponse(500, 'CHANNEL_HEALTH_ERROR', 'Unable to verify channel health', err, rl.headers);
  }
}
