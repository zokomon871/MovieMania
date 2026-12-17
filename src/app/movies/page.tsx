import React from 'react';
import { unstable_cache } from 'next/cache';
import { getTrendingMovies, getPopularMovies, getLatestMovies, getUpcomingMovies } from '@/lib/tmdb';
import { getMovieGenreShelves } from '@/lib/catalogShelves';
import { MoviesExplorer } from '@/components/movies/MoviesExplorer';

export const revalidate = 180;

const getCachedMoviesPayload = unstable_cache(
  async () => {
    const [trendingRes, popularRes, latestRes, upcomingRes, shelvesRes] = await Promise.allSettled([
      getTrendingMovies(),
      getPopularMovies(),
      getLatestMovies(),
      getUpcomingMovies(20),
      getMovieGenreShelves(),
    ]);

    return {
      trending: trendingRes.status === 'fulfilled' ? trendingRes.value : [],
      popular: popularRes.status === 'fulfilled' ? popularRes.value : [],
      latest: latestRes.status === 'fulfilled' ? latestRes.value : [],
      upcoming: upcomingRes.status === 'fulfilled' ? upcomingRes.value : [],
      shelves: shelvesRes.status === 'fulfilled' ? shelvesRes.value : [],
    };
  },
  ['movies-page-v3'],
  { revalidate: 180, tags: ['catalog'] }
);

export default async function MoviesPage() {
  const { trending, popular, latest, upcoming, shelves } = await getCachedMoviesPayload();
  const heroMovie = latest[0] || trending[0] || popular[0];

  return (
    <main id="main-content" tabIndex={-1} className="page-explorer-shell">
      <div className="container explorer-page-container">
        <MoviesExplorer
          heroMovie={heroMovie}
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
