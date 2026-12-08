import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { runSyncPipeline, getSyncStats } from '@/lib/syncEngine';
import { guardApiRateLimit, RATE_LIMIT_TIERS } from '@/lib/rateLimit';
import { sanitizedErrorResponse } from '@/lib/apiError';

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

export async function GET(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'sync-status', RATE_LIMIT_TIERS.CATALOG);
  if (rl.response) return rl.response;

  const stats = getSyncStats();
  return NextResponse.json({ success: true, stats }, { headers: rl.headers });
}

export async function POST(req: NextRequest) {
  const rl = await guardApiRateLimit(req, 'sync-trigger', RATE_LIMIT_TIERS.SYNC);
  if (rl.response) return rl.response;

  if (!isAuthorizedSyncRequest(req)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401, headers: rl.headers });
  }

  try {
    const { searchParams } = new URL(req.url);
    const asyncMode = searchParams.get('async') === 'true';

    if (asyncMode) {
      runSyncPipeline()
        .then((res) => {
          if (res.status === 'completed') {
            revalidateTag('catalog');
            revalidateTag('channels');
          }
        })
        .catch(console.error);
      return NextResponse.json(
        {
          success: true,
          message: 'Sync started in background',
          stats: getSyncStats(),
        },
        { headers: rl.headers }
      );
    }

    const stats = await runSyncPipeline();
    if (stats.status === 'completed') {
      revalidateTag('catalog');
      revalidateTag('channels');
    }
    return NextResponse.json({ success: stats.status === 'completed', stats }, { headers: rl.headers });
  } catch (error) {
    return sanitizedErrorResponse(500, 'SYNC_PIPELINE_ERROR', 'Sync operation failed', error, rl.headers, {
      success: false,
    });
  }
}
