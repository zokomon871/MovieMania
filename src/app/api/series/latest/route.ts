import { NextResponse } from 'next/server';
import { getLatestSeries } from '@/lib/seriesService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json({ results: await getLatestSeries() });
  } catch (error) {
    return NextResponse.json({ results: [], error: String(error) }, { status: 500 });
  }
}
