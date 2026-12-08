import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMovieDetails, getTrendingMovies } from '@/lib/tmdb';
import { MovieDetailView } from '@/components/movies/MovieDetailView';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const movie = await getMovieDetails(params.id).catch(() => null);
  if (!movie) return { title: 'Movie Not Found — MovieMania' };
  const year = movie.release_date ? ` (${String(movie.release_date).slice(0, 4)})` : '';
  return {
    title: `${movie.title}${year} — Watch on MovieMania`,
    description: movie.overview ? movie.overview.slice(0, 155) : `Stream ${movie.title} in HD on MovieMania.`,
  };
}

export default async function MoviePlayerPage({ params }: { params: { id: string } }) {
  // Fetch movie details and related trending in PARALLEL to avoid sequential waterfall delay
  const [movie, trending] = await Promise.all([
    getMovieDetails(params.id),
    getTrendingMovies(),
  ]);

  if (!movie) notFound();

  const related = trending.filter((m) => m.id !== movie.id).slice(0, 12);

  return <MovieDetailView movie={movie} relatedMovies={related} />;
}
