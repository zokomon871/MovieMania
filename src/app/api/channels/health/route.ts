import { NextRequest, NextResponse } from 'next/server';
import { checkChannelHealth, checkStreamHealth } from '@/lib/streamHealth';
import { getChannelsCollection } from '@/lib/mongodb';
import { invalidateCachePattern } from '@/lib/redis';
import { validateExternalStreamUrl } from '@/lib/urlSecurity';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const streamUrl = searchParams.get('url');

  if (!streamUrl) {
    return NextResponse.json({ error: 'Missing stream url parameter' }, { status: 400 });
  }

  const check = await validateExternalStreamUrl(streamUrl);
  if (!check.ok) {
    return NextResponse.json({ online: false, error: check.reason }, { status: 403 });
  }

  const result = await checkStreamHealth(check.url.toString(), 3000);
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const channelId = typeof body?.channelId === 'string' ? body.channelId.trim() : '';

    if (!channelId || channelId.length > 120) {
      return NextResponse.json({ error: 'Invalid channelId' }, { status: 400 });
    }

    const col = await getChannelsCollection();
    const channel = await col.findOne({ id: channelId });
    if (!channel) {
      return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
    }

    // Verify stream status server-side before mutating channel health in MongoDB
    const verified = await checkChannelHealth(channel, 3000);
    await col.updateOne(
      { id: channelId },
      { $set: { online: verified.online, last_checked: new Date() } }
    );

    try {
      await invalidateCachePattern('channels:*');
    } catch {
      // ignore cache invalidation warnings
    }

    return NextResponse.json({ success: true, channelId, online: verified.online });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
