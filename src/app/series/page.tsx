import React from 'react';
import { unstable_cache } from 'next/cache';
import { getTrendingSeries, getPopularSeries, getLatestSeries } from '@/lib/seriesService';
import { getSeriesGenreShelves } from '@/lib/catalogShelves';
import { SeriesExplorer } from '@/components/series/SeriesExplorer';

export const revalidate = 300;

const getCachedSeriesPayload = unstable_cache(
  async () => {
    const [trendingRes, popularRes, latestRes, shelvesRes] = await Promise.allSettled([
      getTrendingSeries(20),
      getPopularSeries(1, 20),
      getLatestSeries(20),
      getSeriesGenreShelves(),
    ]);

    return {
      trending: trendingRes.status === 'fulfilled' ? trendingRes.value : [],
      popular: popularRes.status === 'fulfilled' ? popularRes.value : [],
      latest: latestRes.status === 'fulfilled' ? latestRes.value : [],
      shelves: shelvesRes.status === 'fulfilled' ? shelvesRes.value : [],
    };
  },
  ['series-page-v2'],
  { revalidate: 300, tags: ['catalog'] }
);

export default async function SeriesPage() {
  const { trending, popular, latest, shelves } = await getCachedSeriesPayload();

  return (
    <main id="main-content" tabIndex={-1} className="page-explorer-shell">
      <div className="container explorer-page-container">
        <SeriesExplorer
          initialTrending={trending}
          initialPopular={popular}
          initialLatest={latest}
          initialShelves={shelves}
        />
      </div>
    </main>
  );
}
