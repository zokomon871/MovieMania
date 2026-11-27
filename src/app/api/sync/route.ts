import { NextRequest, NextResponse } from 'next/server';
import { runSyncPipeline, getSyncStats } from '@/lib/syncEngine';

export const dynamic = 'force-dynamic';

function isAuthorizedSyncRequest(req: NextRequest): boolean {
  const secret = process.env.ADMIN_SYNC_SECRET;
  if (!secret) {
    // Fail closed in production when secret is unconfigured
    return process.env.NODE_ENV !== 'production';
  }
  const authHeader = req.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerSecret = req.headers.get('x-admin-secret') || '';
  return bearer === secret || headerSecret === secret;
}

export async function GET() {
  const stats = getSyncStats();
  return NextResponse.json({ success: true, stats });
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedSyncRequest(req)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const asyncMode = searchParams.get('async') === 'true';

    if (asyncMode) {
      runSyncPipeline().catch(console.error);
      return NextResponse.json({
        success: true,
        message: 'Sync started in background',
        stats: getSyncStats(),
      });
    }

    const stats = await runSyncPipeline();
    return NextResponse.json({ success: stats.status === 'completed', stats });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
