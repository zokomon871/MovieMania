'use client';

import React from 'react';
import { Tv } from 'lucide-react';
import { ISeries } from '@/lib/types';
import { CatalogGenreShelf } from '@/lib/catalogShelves';
import { CatalogExplorer } from '@/components/explorer/CatalogExplorer';

export const SERIES_GENRES = [
  'All',
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Fantasy',
  'Mystery',
  'Sci-Fi',
  'Thriller',
];

interface Props {
  initialTrending: ISeries[];
  initialPopular: ISeries[];
  initialLatest: ISeries[];
  initialUpcoming?: ISeries[];
  initialShelves?: Array<CatalogGenreShelf<ISeries>>;
}

export function SeriesExplorer({
  initialTrending,
  initialPopular,
  initialLatest,
  initialUpcoming = [],
  initialShelves = [],
}: Props) {
  const heroSeries = initialLatest[0] || initialTrending[0] || initialPopular[0];

  return (
    <CatalogExplorer
      kind="series"
      pageTitle="TV Shows"
      genres={SERIES_GENRES}
      heroSeries={heroSeries}
      heroBadgeText="FEATURED SERIES"
      initialTrending={initialTrending}
      initialPopular={initialPopular}
      initialLatest={initialLatest}
      initialUpcoming={initialUpcoming}
      initialShelves={initialShelves}
      shelfIcon={<Tv size={20} color="var(--accent-text)" />}
    />
  );
}

export default SeriesExplorer;
