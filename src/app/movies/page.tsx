import React from 'react';
import { getTrendingMovies, getPopularMovies, getLatestMovies } from '@/lib/tmdb';
import { MoviesExplorer } from '@/components/movies/MoviesExplorer';

export const dynamic = 'force-dynamic';

export default async function MoviesPage() {
  const [trendingRes, popularRes, latestRes] = await Promise.allSettled([
    getTrendingMovies(),
    getPopularMovies(),
    getLatestMovies(),
  ]);

  const trending = trendingRes.status === 'fulfilled' ? trendingRes.value : [];
  const popular = popularRes.status === 'fulfilled' ? popularRes.value : [];
  const latest = latestRes.status === 'fulfilled' ? latestRes.value : [];
  const heroMovie = latest[0] || trending[0] || popular[0];

  return (
    <main id="main-content" tabIndex={-1} style={{ minHeight: '100vh', paddingBottom: '100px' }}>
      <div className="container" style={{ paddingTop: '16px' }}>
        <MoviesExplorer heroMovie={heroMovie} initialTrending={trending} initialPopular={popular} initialLatest={latest} />
      </div>
    </main>
  );
}
