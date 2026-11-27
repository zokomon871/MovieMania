import React from 'react';
import { getTrendingMovies, getPopularMovies } from '@/lib/tmdb';
import { MoviesExplorer } from '@/components/movies/MoviesExplorer';

export const dynamic = 'force-dynamic';

export default async function MoviesPage() {
  const [trendingRes, popularRes] = await Promise.allSettled([
    getTrendingMovies(),
    getPopularMovies(),
  ]);

  const trending = trendingRes.status === 'fulfilled' ? trendingRes.value : [];
  const popular = popularRes.status === 'fulfilled' ? popularRes.value : [];
  const heroMovie = trending[0] || popular[0];

  return (
    <main id="main-content" tabIndex={-1} style={{ minHeight: '100vh', paddingBottom: '100px' }}>
      <div className="container" style={{ paddingTop: '16px' }}>
        <MoviesExplorer heroMovie={heroMovie} initialTrending={trending} initialPopular={popular} />
      </div>
    </main>
  );
}
