'use client';

import React from 'react';
import { Film } from 'lucide-react';
import { ITMDBMovie } from '@/lib/types';
import { CatalogGenreShelf } from '@/lib/catalogShelves';
import { CatalogExplorer } from '@/components/explorer/CatalogExplorer';

export const MOVIE_GENRES = [
  'All',
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Drama',
  'Fantasy',
  'Horror',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Thriller',
];

interface Props {
  heroMovie?: ITMDBMovie;
  initialTrending: ITMDBMovie[];
  initialPopular: ITMDBMovie[];
  initialLatest: ITMDBMovie[];
  initialUpcoming?: ITMDBMovie[];
  initialShelves?: Array<CatalogGenreShelf<ITMDBMovie>>;
}

export function MoviesExplorer({
  heroMovie,
  initialTrending,
  initialPopular,
  initialLatest,
  initialUpcoming = [],
  initialShelves = [],
}: Props) {
  return (
    <CatalogExplorer
      kind="movie"
      pageTitle="Movies"
      genres={MOVIE_GENRES}
      heroMovie={heroMovie}
      heroBadgeText="FEATURED MOVIE"
      initialTrending={initialTrending}
      initialPopular={initialPopular}
      initialLatest={initialLatest}
      initialUpcoming={initialUpcoming}
      initialShelves={initialShelves}
      shelfIcon={<Film size={20} color="var(--accent-text)" />}
    />
  );
}

export default MoviesExplorer;
