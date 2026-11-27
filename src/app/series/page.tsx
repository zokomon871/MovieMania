import React from 'react';
import { getTrendingSeries, getPopularSeries } from '@/lib/seriesService';
import { SeriesExplorer } from '@/components/series/SeriesExplorer';

export const dynamic = 'force-dynamic';

export default async function SeriesPage() {
  const [trendingRes, popularRes] = await Promise.allSettled([
    getTrendingSeries(20),
    getPopularSeries(1, 20),
  ]);

  const trending = trendingRes.status === 'fulfilled' ? trendingRes.value : [];
  const popular = popularRes.status === 'fulfilled' ? popularRes.value : [];

  return (
    <main id="main-content" tabIndex={-1} style={{ minHeight: '100vh', paddingBottom: '100px' }}>
      <div className="container" style={{ paddingTop: '16px' }}>
        <SeriesExplorer initialTrending={trending} initialPopular={popular} />
      </div>
    </main>
  );
}
