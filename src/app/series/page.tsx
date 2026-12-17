import React from 'react';
import { unstable_cache } from 'next/cache';
import { getTrendingSeries, getPopularSeries, getLatestSeries, getUpcomingSeries } from '@/lib/seriesService';
import { getSeriesGenreShelves } from '@/lib/catalogShelves';
import { SeriesExplorer } from '@/components/series/SeriesExplorer';

export const revalidate = 180;

const getCachedSeriesPayload = unstable_cache(
  async () => {
    const [trendingRes, popularRes, latestRes, upcomingRes, shelvesRes] = await Promise.allSettled([
      getTrendingSeries(20),
      getPopularSeries(1, 20),
      getLatestSeries(20),
      getUpcomingSeries(20),
      getSeriesGenreShelves(),
    ]);

    return {
      trending: trendingRes.status === 'fulfilled' ? trendingRes.value : [],
      popular: popularRes.status === 'fulfilled' ? popularRes.value : [],
      latest: latestRes.status === 'fulfilled' ? latestRes.value : [],
      upcoming: upcomingRes.status === 'fulfilled' ? upcomingRes.value : [],
      shelves: shelvesRes.status === 'fulfilled' ? shelvesRes.value : [],
    };
  },
  ['series-page-v3'],
  { revalidate: 180, tags: ['catalog'] }
);

export default async function SeriesPage() {
  const { trending, popular, latest, upcoming, shelves } = await getCachedSeriesPayload();

  return (
    <main id="main-content" tabIndex={-1} className="page-explorer-shell">
      <div className="container explorer-page-container">
        <SeriesExplorer
          initialTrending={trending}
          initialPopular={popular}
          initialLatest={latest}
          initialUpcoming={upcoming}
          initialShelves={shelves}
        />
      </div>
    </main>
  );
}
