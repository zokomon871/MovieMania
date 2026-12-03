import { NextResponse } from 'next/server';
import { getLatestMovies } from '@/lib/tmdb';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json({ results: await getLatestMovies() });
  } catch (error) {
    return NextResponse.json({ results: [], error: String(error) }, { status: 500 });
  }
}
