import React from 'react';
import { searchMovies } from '@/lib/tmdb';
import { searchSeries } from '@/lib/seriesService';
import { AnimeExplorer } from '@/components/anime/AnimeExplorer';

export const dynamic = 'force-dynamic';

export default async function AnimePage() {
  const [moviesRes, seriesRes] = await Promise.allSettled([
    searchMovies('', 'Animation', 'rating', 0, 1),
    searchSeries('', 'Animation', 'rating', 0, 1),
  ]);

  const animeMovies = moviesRes.status === 'fulfilled' ? moviesRes.value : [];
  const animeSeries = seriesRes.status === 'fulfilled' ? seriesRes.value : [];

  return (
    <main id="main-content" tabIndex={-1} style={{ minHeight: '100vh', paddingBottom: '100px' }}>
      <div className="container" style={{ paddingTop: '16px' }}>
        <AnimeExplorer initialMovies={animeMovies} initialSeries={animeSeries} />
      </div>
    </main>
  );
}
