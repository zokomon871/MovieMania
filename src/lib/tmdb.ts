import { ITMDBMovie, IMovie } from './types';
import {
  searchMoviesFromDb,
  getMovieByIdFromDb,
  saveDiscoveredMoviesToDb,
} from './movieService';
import { getCachedJson, setCachedJson } from './redis';
import { getCatalog, getLatestCatalog, recentPopular } from './freshCatalog';

const CINEMETA_URL = 'https://v3-cinemeta.strem.io';

// ── Bounded In-Memory Zero-Latency Cache ──
const MAX_MEM_ENTRIES = 250;
const memoryCache = new Map<string, { data: any; exp: number }>();

function getMem<T>(key: string): T | null {
  const item = memoryCache.get(key);
  if (!item) return null;
  if (Date.now() > item.exp) {
    memoryCache.delete(key);
    return null;
  }
  return item.data as T;
}

function setMem<T>(key: string, data: T, ttlSec = 300): void {
  if (memoryCache.size >= MAX_MEM_ENTRIES) {
    const oldest = memoryCache.keys().next().value;
    if (oldest) memoryCache.delete(oldest);
  }
  memoryCache.set(key, { data, exp: Date.now() + ttlSec * 1000 });
}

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

export async function getTrendingMovies(): Promise<ITMDBMovie[]> {
  const cacheKey = 'movies:fresh:recent-popular:v3';
  const mem = getMem<ITMDBMovie[]>(cacheKey);
  if (mem) return mem;
  const cached = await getCachedJson<ITMDBMovie[]>(cacheKey);
  if (cached) {
    setMem(cacheKey, cached, 120);
    return cached;
  }
  try {
    const items = recentPopular(await getCatalog('movie', 'top')).map(normalizeMeta);
    setMem(cacheKey, items, 120);
    await setCachedJson(cacheKey, items, 120);
    return items;
  } catch (error) {
    console.warn('[Movies] Recent popular feed unavailable:', error);
    return [];
  }
}

export async function getPopularMovies(page = 1): Promise<ITMDBMovie[]> {
  const safePage = Math.max(1, Math.min(100, Math.floor(page) || 1));
  const cacheKey = `movies:fresh:popular:p${safePage}:v3`;
  const mem = getMem<ITMDBMovie[]>(cacheKey);
  if (mem) return mem;
  const cached = await getCachedJson<ITMDBMovie[]>(cacheKey);
  if (cached) {
    setMem(cacheKey, cached, 120);
    return cached;
  }
  try {
    const extra = safePage > 1 ? `skip=${(safePage - 1) * 20}` : '';
    const items = (await getCatalog('movie', 'top', extra)).slice(0, 20).map(normalizeMeta);
    setMem(cacheKey, items, 120);
    await setCachedJson(cacheKey, items, 120);
    return items;
  } catch (error) {
    console.warn(`[Movies] Popular feed unavailable (page ${safePage}):`, error);
    return [];
  }
}

export async function getLatestMovies(): Promise<ITMDBMovie[]> {
  const year = new Date().getUTCFullYear();
  const cacheKey = `movies:fresh:latest:${year}:v3`;
  const mem = getMem<ITMDBMovie[]>(cacheKey);
  if (mem) return mem;
  const cached = await getCachedJson<ITMDBMovie[]>(cacheKey);
  if (cached) {
    setMem(cacheKey, cached, 120);
    return cached;
  }
  try {
    const items = (await getLatestCatalog('movie')).slice(0, 20).map(normalizeMeta);
    setMem(cacheKey, items, 120);
    await setCachedJson(cacheKey, items, 120);
    return items;
  } catch (error) {
    console.warn('[Movies] Latest feed unavailable:', error);
    return [];
  }
}

export async function searchMovies(query = '', genre = '', sortBy = 'rating', minRating = 0, page = 1): Promise<ITMDBMovie[]> {
  const q = query.trim();
  if (!q && (!genre || genre === 'All')) return [];

  try {
    const skip = Math.max(0, (Math.floor(page) - 1) * 24);
    const filter = q ? `search=${encodeURIComponent(q)}` : `genre=${encodeURIComponent(genre)}`;
    const extra = skip ? `${filter}&skip=${skip}` : filter;
    const metas = await getCatalog('movie', 'top', extra);
    const items = metas.map(normalizeMeta).filter((m) => m.vote_average >= minRating);
    if (sortBy === 'year') items.sort((a, b) => String(b.release_date).localeCompare(String(a.release_date)));
    else if (sortBy === 'title') items.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'rating') items.sort((a, b) => b.vote_average - a.vote_average);
    return items.slice(0, 24);
  } catch (error) {
    console.warn('[Movies] Live search unavailable:', error);
    return q ? searchMoviesFromDb(q, genre, sortBy, minRating, page, 24) : [];
  }
}

export async function getMovieDetails(id: string): Promise<ITMDBMovie | null> {
  const memKey = `movie:detail:${id}`;
  const mem = getMem<ITMDBMovie>(memKey);
  if (mem) return mem;

  const local = await getMovieByIdFromDb(id);
  // If already in database WITH numeric TMDB ID and overview, return immediately
  if (local && local.tmdbId && local.overview) {
    setMem(memKey, local, 300);
    return local;
  }

  console.log(`[Movies] ℹ️ Movie "${id}" needs enrichment (missing TMDB ID or overview). Fetching from Cinemeta...`);
  try {
    const res = await fetch(`${CINEMETA_URL}/meta/movie/${id}.json`);
    if (!res.ok) return local;
    const m = (await res.json()).meta;
    if (!m?.id || !m?.name) return local;

    const tmdbId = m.moviedb_id || m.tmdb_id || local?.tmdbId || undefined;
    const movieDoc: IMovie = {
      id: m.id,
      title: m.name,
      year: m.releaseInfo || m.year || (local?.release_date || ''),
      overview: m.description || (local?.overview || ''),
      poster: m.poster || (local?.poster_path || null),
      backdrop: m.background || m.poster || (local?.backdrop_path || null),
      rating: m.imdbRating ? parseFloat(m.imdbRating) : (local?.vote_average || 0),
      genres: Array.isArray(m.genres) ? m.genres : [],
      type: 'movie',
      tmdbId,
      cast: Array.isArray(m.cast) ? m.cast : (local?.cast || []),
      director: Array.isArray(m.director) ? m.director : (local?.director || []),
    };

    await saveDiscoveredMoviesToDb([movieDoc]);
    const finalMovie = normalizeMeta({ ...m, moviedb_id: tmdbId });
    setMem(memKey, finalMovie, 300);
    return finalMovie;
  } catch (err: any) {
    console.warn(`[Movies] ⚠️ Failed to fetch details for ${id}:`, err.message);
    return local;
  }
}

export { getStreamEmbedUrl, getImageUrl } from './mediaUtils';
