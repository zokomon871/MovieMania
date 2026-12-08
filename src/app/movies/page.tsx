import React from 'react';
import { unstable_cache } from 'next/cache';
import { getTrendingMovies, getPopularMovies, getLatestMovies } from '@/lib/tmdb';
import { getMovieGenreShelves } from '@/lib/catalogShelves';
import { MoviesExplorer } from '@/components/movies/MoviesExplorer';

export const revalidate = 300;

const getCachedMoviesPayload = unstable_cache(
  async () => {
    const [trendingRes, popularRes, latestRes, shelvesRes] = await Promise.allSettled([
      getTrendingMovies(),
      getPopularMovies(),
      getLatestMovies(),
      getMovieGenreShelves(),
    ]);

    return {
      trending: trendingRes.status === 'fulfilled' ? trendingRes.value : [],
      popular: popularRes.status === 'fulfilled' ? popularRes.value : [],
      latest: latestRes.status === 'fulfilled' ? latestRes.value : [],
      shelves: shelvesRes.status === 'fulfilled' ? shelvesRes.value : [],
    };
  },
  ['movies-page-v2'],
  { revalidate: 300, tags: ['catalog'] }
);

export default async function MoviesPage() {
  const { trending, popular, latest, shelves } = await getCachedMoviesPayload();
  const heroMovie = latest[0] || trending[0] || popular[0];

  return (
    <main id="main-content" tabIndex={-1} className="page-explorer-shell">
      <div className="container explorer-page-container">
        <MoviesExplorer
          heroMovie={heroMovie}
          initialTrending={trending}
          initialPopular={popular}
          initialLatest={latest}
          initialShelves={shelves}
        />
      </div>
    </main>
  );
}
