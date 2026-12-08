import { ITMDBMovie, ISeries } from './types';
import { searchMovies } from './tmdb';
import { searchSeries } from './seriesService';
import { loadWithMultiTierCache } from './multiTierCache';

export interface CatalogGenreShelf<T> {
  genre: string;
  title: string;
  items: T[];
}

const MOVIE_SHELF_SPECS: Array<{ genre: string; title: string }> = [
  { genre: 'Action', title: 'Action & Adventure Blockbusters' },
  { genre: 'Sci-Fi', title: 'Sci-Fi & Fantasy Epics' },
  { genre: 'Drama', title: 'Critically Acclaimed Dramas' },
  { genre: 'Comedy', title: 'Laugh-Out-Loud Comedies' },
  { genre: 'Horror', title: 'Chilling Horror & Thrillers' },
  { genre: 'Animation', title: 'Animation & Family Hits' },
];

const SERIES_SHELF_SPECS: Array<{ genre: string; title: string }> = [
  { genre: 'Drama', title: 'Binge-Worthy TV Dramas' },
  { genre: 'Action', title: 'Action & Sci-Fi Television' },
  { genre: 'Crime', title: 'Crime, Heists & Mystery Shows' },
  { genre: 'Comedy', title: 'Comedy Series & Sitcoms' },
  { genre: 'Animation', title: 'Anime & Animated Series' },
];

export async function getMovieGenreShelves(): Promise<Array<CatalogGenreShelf<ITMDBMovie>>> {
  return loadWithMultiTierCache({
    key: 'catalog:shelves:movie:v4',
    ttlSec: 300,
    staleTtlSec: 3600,
    isUsable: (shelves) => shelves.some((s) => s.items.length > 0),
    loader: async () => {
      const settled = await Promise.allSettled(
        MOVIE_SHELF_SPECS.map(async (spec) => ({
          ...spec,
          items: await searchMovies('', spec.genre, 'rating', 0, 1),
        }))
      );
      return settled.map((res, idx) =>
        res.status === 'fulfilled'
          ? res.value
          : { ...MOVIE_SHELF_SPECS[idx], items: [] }
      );
    },
  }).catch(() => []);
}

export async function getSeriesGenreShelves(): Promise<Array<CatalogGenreShelf<ISeries>>> {
  return loadWithMultiTierCache({
    key: 'catalog:shelves:series:v4',
    ttlSec: 300,
    staleTtlSec: 3600,
    isUsable: (shelves) => shelves.some((s) => s.items.length > 0),
    loader: async () => {
      const settled = await Promise.allSettled(
        SERIES_SHELF_SPECS.map(async (spec) => ({
          ...spec,
          items: await searchSeries('', spec.genre, 'rating', 0, 1),
        }))
      );
      return settled.map((res, idx) =>
        res.status === 'fulfilled'
          ? res.value
          : { ...SERIES_SHELF_SPECS[idx], items: [] }
      );
    },
  }).catch(() => []);
}
