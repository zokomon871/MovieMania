import { ITMDBMovie, IMovie } from './types';
import {
  getTrendingMoviesFromDb,
  getPopularMoviesFromDb,
  searchMoviesFromDb,
  getMovieByIdFromDb,
  saveDiscoveredMoviesToDb,
} from './movieService';
import { getCatalog, getLatestCatalog, getUpcomingCatalog, recentPopular } from './freshCatalog';
import { loadWithMultiTierCache } from './multiTierCache';
import { getCircuitBreaker } from '@/infra/circuitBreaker';

const CINEMETA_URL = 'https://v3-cinemeta.strem.io';
const cinemetaBreaker = getCircuitBreaker('cinemeta');

function normalizeMeta(m: any): ITMDBMovie {
  return {
    id: m.id,
    title: m.name || m.title || 'Untitled',
    poster_path: m.poster || null,
    backdrop_path: m.background || m.poster || null,
    overview: m.description || '',
    release_date: m.releaseInfo || m.year || '',
    vote_average: m.imdbRating ? parseFloat(m.imdbRating) : 0,
    genres: Array.isArray(m.genres) ? m.genres : [],
    tmdbId: m.moviedb_id || m.tmdb_id || undefined,
    cast: Array.isArray(m.cast) ? m.cast : [],
    director: Array.isArray(m.director) ? m.director : [],
  };
}

function toMovieDoc(m: ITMDBMovie): IMovie {
  return {
    id: String(m.id),
    title: m.title,
    year: String(m.release_date || ''),
    overview: m.overview || '',
    poster: m.poster_path,
    backdrop: m.backdrop_path,
    rating: m.vote_average,
    genres: m.genres || [],
    type: 'movie',
    tmdbId: m.tmdbId,
    cast: m.cast || [],
    director: m.director || [],
  };
}

export async function getTrendingMovies(): Promise<ITMDBMovie[]> {
  try {
    return await loadWithMultiTierCache<ITMDBMovie[]>({
      key: 'movies:v4:trending',
      ttlSec: 300,
      staleTtlSec: 3600,
      isUsable: (items) => Array.isArray(items) && items.length > 0,
      loader: async () => {
        const items = recentPopular(await getCatalog('movie', 'top')).map(normalizeMeta);
        if (items.length > 0) {
          saveDiscoveredMoviesToDb(items.slice(0, 20).map(toMovieDoc)).catch(() => {});
        }
        return items;
      },
      fallback: () => getTrendingMoviesFromDb(20),
    });
  } catch (error) {
    console.warn('[Movies] Trending unavailable, checking DB fallback:', error);
    return getTrendingMoviesFromDb(20).catch(() => []);
  }
}

function isReleasedMovieYear(m: ITMDBMovie): boolean {
  const year = new Date().getUTCFullYear();
  const match = String(m.release_date || '').match(/(?:19|20)\d{2}/);
  const y = match ? Number(match[0]) : 0;
  return y > 0 && y <= year;
}

export async function getPopularMovies(page = 1): Promise<ITMDBMovie[]> {
  const safePage = Math.max(1, Math.min(100, Math.floor(page) || 1));
  try {
    return await loadWithMultiTierCache<ITMDBMovie[]>({
      key: `movies:v5:popular:p${safePage}`,
      ttlSec: 300,
      staleTtlSec: 3600,
      isUsable: (items) => Array.isArray(items) && items.length > 0,
      loader: async () => {
        const extra = safePage > 1 ? `skip=${(safePage - 1) * 20}` : '';
        const items = (await getCatalog('movie', 'top', extra))
          .map(normalizeMeta)
          .filter(isReleasedMovieYear)
          .slice(0, 20);
        if (items.length > 0 && safePage === 1) {
          saveDiscoveredMoviesToDb(items.map(toMovieDoc)).catch(() => {});
        }
        return items;
      },
      fallback: async () => (await getPopularMoviesFromDb(safePage, 40)).filter(isReleasedMovieYear).slice(0, 20),
    });
  } catch (error) {
    console.warn(`[Movies] Popular feed unavailable (page ${safePage}):`, error);
    return getPopularMoviesFromDb(safePage, 40)
      .then((items) => items.filter(isReleasedMovieYear).slice(0, 20))
      .catch(() => []);
  }
}

export async function getLatestMovies(): Promise<ITMDBMovie[]> {
  const year = new Date().getUTCFullYear();
  const isReleasedMovie = (m: ITMDBMovie) => {
    const match = String(m.release_date || '').match(/(?:19|20)\d{2}/);
    const y = match ? Number(match[0]) : 0;
    return y > 0 && y <= year;
  };
  try {
    return await loadWithMultiTierCache<ITMDBMovie[]>({
      key: `movies:v5:latest:${year}`,
      ttlSec: 300,
      staleTtlSec: 3600,
      isUsable: (items) => Array.isArray(items) && items.length > 0,
      loader: async () => {
        const items = (await getLatestCatalog('movie')).slice(0, 20).map(normalizeMeta).filter(isReleasedMovie);
        if (items.length > 0) {
          saveDiscoveredMoviesToDb(items.map(toMovieDoc)).catch(() => {});
        }
        return items;
      },
      fallback: async () => (await searchMoviesFromDb('', '', 'year', 0, 1, 40)).filter(isReleasedMovie).slice(0, 20),
    });
  } catch (error) {
    console.warn('[Movies] Latest feed unavailable:', error);
    return searchMoviesFromDb('', '', 'year', 0, 1, 40)
      .then((items) => items.filter(isReleasedMovie).slice(0, 20))
      .catch(() => []);
  }
}

export async function getUpcomingMovies(limit = 20): Promise<ITMDBMovie[]> {
  const safeLimit = Math.max(1, Math.min(40, Math.floor(limit) || 20));
  const year = new Date().getUTCFullYear();
  try {
    return await loadWithMultiTierCache<ITMDBMovie[]>({
      key: `movies:v4:upcoming:${year}:l${safeLimit}`,
      ttlSec: 300,
      staleTtlSec: 3600,
      isUsable: (items) => Array.isArray(items) && items.length > 0,
      loader: async () => {
        const items = (await getUpcomingCatalog('movie', safeLimit)).map(normalizeMeta);
        if (items.length > 0) {
          saveDiscoveredMoviesToDb(items.map(toMovieDoc)).catch(() => {});
        }
        return items;
      },
      fallback: () => searchMoviesFromDb('', '', 'year', 0, 1, safeLimit),
    });
  } catch (error) {
    console.warn('[Movies] Upcoming feed unavailable:', error);
    return searchMoviesFromDb('', '', 'year', 0, 1, safeLimit).catch(() => []);
  }
}

function sortAndSliceMovies(items: ITMDBMovie[], sortBy: string, minRating: number): ITMDBMovie[] {
  const filtered = items.filter((m) => m.vote_average >= minRating);
  if (sortBy === 'year') {
    filtered.sort((a, b) => String(b.release_date).localeCompare(String(a.release_date)));
  } else if (sortBy === 'title') {
    filtered.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    filtered.sort((a, b) => b.vote_average - a.vote_average);
  }
  return filtered.slice(0, 24);
}

export async function searchMovies(
  query = '',
  genre = '',
  sortBy = 'rating',
  minRating = 0,
  page = 1
): Promise<ITMDBMovie[]> {
  const q = query.trim();
  const normalizedGenre = genre === 'All' ? '' : genre.trim();
  const safePage = Math.max(1, Math.min(50, Math.floor(page) || 1));

  if (!q && !normalizedGenre) {
    return getPopularMovies(safePage);
  }

  const cacheKey = `movies:v4:search:q=${encodeURIComponent(q.toLowerCase())}:g=${encodeURIComponent(normalizedGenre.toLowerCase())}:s=${sortBy}:r=${minRating}:p=${safePage}`;

  try {
    return await loadWithMultiTierCache<ITMDBMovie[]>({
      key: cacheKey,
      ttlSec: 180,
      staleTtlSec: 1800,
      isUsable: (items) => Array.isArray(items) && items.length > 0,
      loader: async () => {
        const skip = Math.max(0, (safePage - 1) * 24);
        const filter = q
          ? `search=${encodeURIComponent(q)}`
          : `genre=${encodeURIComponent(normalizedGenre)}`;
        const extra = skip ? `${filter}&skip=${skip}` : filter;

        const [liveMetas, dbItems] = await Promise.all([
          getCatalog('movie', 'top', extra),
          normalizedGenre && !q
            ? searchMoviesFromDb('', normalizedGenre, sortBy, minRating, safePage, 24).catch(() => [])
            : Promise.resolve([] as ITMDBMovie[]),
        ]);

        const merged = new Map<string, ITMDBMovie>();
        for (const item of liveMetas.map(normalizeMeta)) {
          merged.set(String(item.id), item);
        }
        for (const dbItem of dbItems) {
          if (!merged.has(String(dbItem.id))) {
            merged.set(String(dbItem.id), dbItem);
          }
        }
        return sortAndSliceMovies(Array.from(merged.values()), sortBy, minRating);
      },
      fallback: () => searchMoviesFromDb(q, normalizedGenre, sortBy, minRating, safePage, 24),
    });
  } catch (error) {
    console.warn('[Movies] Live search unavailable, querying DB fallback:', error);
    return searchMoviesFromDb(q, normalizedGenre, sortBy, minRating, safePage, 24).catch(() => []);
  }
}

export async function getMovieDetails(id: string): Promise<ITMDBMovie | null> {
  const safeId = id.trim();
  const cacheKey = `movies:v4:detail:${safeId}`;

  return loadWithMultiTierCache<ITMDBMovie | null>({
    key: cacheKey,
    ttlSec: 300,
    staleTtlSec: 86400,
    isUsable: (item) => Boolean(item && item.id),
    loader: async () => {
      const local = await getMovieByIdFromDb(safeId).catch(() => null);
      if (local && local.tmdbId && local.overview) {
        return local;
      }

      try {
        const meta = await cinemetaBreaker.execute(async () => {
          const res = await fetch(`${CINEMETA_URL}/meta/movie/${encodeURIComponent(safeId)}.json`, {
            signal: AbortSignal.timeout(4500),
          });
          if (!res.ok) throw new Error(`Cinemeta detail HTTP ${res.status}`);
          const data = await res.json();
          return data?.meta ?? null;
        });

        if (!meta?.id || !meta?.name) return local;

        const tmdbId = meta.moviedb_id || meta.tmdb_id || local?.tmdbId || undefined;
        const movieDoc: IMovie = {
          id: meta.id,
          title: meta.name,
          year: meta.releaseInfo || meta.year || (local?.release_date || ''),
          overview: meta.description || (local?.overview || ''),
          poster: meta.poster || (local?.poster_path || null),
          backdrop: meta.background || meta.poster || (local?.backdrop_path || null),
          rating: meta.imdbRating ? parseFloat(meta.imdbRating) : (local?.vote_average || 0),
          genres: Array.isArray(meta.genres) ? meta.genres : [],
          type: 'movie',
          tmdbId,
          cast: Array.isArray(meta.cast) ? meta.cast : (local?.cast || []),
          director: Array.isArray(meta.director) ? meta.director : (local?.director || []),
        };

        await saveDiscoveredMoviesToDb([movieDoc]).catch(() => {});
        return normalizeMeta({ ...meta, moviedb_id: tmdbId });
      } catch (err: any) {
        console.warn(`[Movies] Failed to fetch details for ${safeId}:`, err?.message || err);
        return local;
      }
    },
    fallback: () => getMovieByIdFromDb(safeId).catch(() => null),
  }).catch(() => getMovieByIdFromDb(safeId).catch(() => null));
}

export { getStreamEmbedUrl, getImageUrl } from './mediaUtils';
