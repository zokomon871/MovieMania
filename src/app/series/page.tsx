import React from 'react';
import { getTrendingSeries, getPopularSeries, getLatestSeries } from '@/lib/seriesService';
import { SeriesExplorer } from '@/components/series/SeriesExplorer';

export const dynamic = 'force-dynamic';

export default async function SeriesPage() {
  const [trendingRes, popularRes, latestRes] = await Promise.allSettled([
    getTrendingSeries(20),
    getPopularSeries(1, 20),
    getLatestSeries(20),
  ]);

  const trending = trendingRes.status === 'fulfilled' ? trendingRes.value : [];
  const popular = popularRes.status === 'fulfilled' ? popularRes.value : [];
  const latest = latestRes.status === 'fulfilled' ? latestRes.value : [];

  return (
    <main id="main-content" tabIndex={-1} style={{ minHeight: '100vh', paddingBottom: '100px' }}>
      <div className="container" style={{ paddingTop: '16px' }}>
        <SeriesExplorer initialTrending={trending} initialPopular={popular} initialLatest={latest} />
      </div>
    </main>
  );
}
