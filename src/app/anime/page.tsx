import React from 'react';
import { unstable_cache } from 'next/cache';
import { searchMovies } from '@/lib/tmdb';
import { searchSeries } from '@/lib/seriesService';
import { AnimeExplorer } from '@/components/anime/AnimeExplorer';

export const revalidate = 300;

const getCachedAnimePayload = unstable_cache(
  async () => {
    const [moviesRes, seriesRes] = await Promise.allSettled([
      searchMovies('', 'Animation', 'rating', 0, 1),
      searchSeries('', 'Animation', 'rating', 0, 1),
    ]);

    return {
      animeMovies: moviesRes.status === 'fulfilled' ? moviesRes.value : [],
      animeSeries: seriesRes.status === 'fulfilled' ? seriesRes.value : [],
    };
  },
  ['anime-page-v2'],
  { revalidate: 300, tags: ['catalog'] }
);

export default async function AnimePage() {
  const { animeMovies, animeSeries } = await getCachedAnimePayload();

  return (
    <main id="main-content" tabIndex={-1} className="page-explorer-shell">
      <div className="container explorer-page-container">
        <AnimeExplorer initialMovies={animeMovies} initialSeries={animeSeries} />
      </div>
    </main>
  );
}
