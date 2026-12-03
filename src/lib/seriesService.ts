import { ISeries, IEpisode } from './types';
import {
  getTrendingSeriesFromDb,
  getPopularSeriesFromDb,
  searchSeriesFromDb,
  getSeriesByIdFromDb,
  saveDiscoveredSeriesToDb,
} from './seriesDb';
import { getCachedJson, setCachedJson } from './redis';
import { getCatalog, getLatestCatalog, recentPopular } from './freshCatalog';

const CINEMETA_URL = 'https://v3-cinemeta.strem.io';

// ── Bounded In-Memory Zero-Latency Cache ──
const MAX_MEM_ENTRIES = 250;
const seriesMemCache = new Map<string, { data: any; exp: number }>();

function getMem<T>(key: string): T | null {
  const item = seriesMemCache.get(key);
  if (!item) return null;
  if (Date.now() > item.exp) {
    seriesMemCache.delete(key);
    return null;
  }
  return item.data as T;
}

function setMem<T>(key: string, data: T, ttlSec = 300): void {
  if (seriesMemCache.size >= MAX_MEM_ENTRIES) {
    const oldest = seriesMemCache.keys().next().value;
    if (oldest) seriesMemCache.delete(oldest);
  }
  seriesMemCache.set(key, { data, exp: Date.now() + ttlSec * 1000 });
}

const normalizeMeta = (s: any): ISeries => ({
  id: s.id, title: s.name || s.title || 'Untitled',
  year: s.releaseInfo || s.year || '', overview: s.description || '',
  poster: s.poster || null, backdrop: s.background || s.poster || null,
  rating: s.imdbRating ? parseFloat(s.imdbRating) : 0,
  genres: Array.isArray(s.genres) ? s.genres : [], seasonsCount: 1,
});

function hasDuplicateEpisodes(eps: IEpisode[]): boolean {
  const seen = new Set<string>();
  for (const e of eps) {
    if (seen.has(`${e.season}:${e.episode}`)) return true;
    seen.add(`${e.season}:${e.episode}`);
  }
  return false;
}

export async function getTrendingSeries(limit = 20): Promise<ISeries[]> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit) || 20));
  const cacheKey = `series:fresh:recent-popular:l${safeLimit}:v3`;
  const mem = getMem<ISeries[]>(cacheKey);
  if (mem) return mem;
  const cached = await getCachedJson<ISeries[]>(cacheKey);
  if (cached) {
    setMem(cacheKey, cached, 120);
    return cached;
  }
  try {
    const items = recentPopular(await getCatalog('series', 'top'), safeLimit).map(normalizeMeta);
    setMem(cacheKey, items, 120);
    await setCachedJson(cacheKey, items, 120);
    return items;
  } catch (error) {
    console.warn('[Series] Recent popular feed unavailable:', error);
    return [];
  }
}

export async function getPopularSeries(page = 1, limit = 20): Promise<ISeries[]> {
  const safePage = Math.max(1, Math.min(100, Math.floor(page) || 1));
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit) || 20));
  const cacheKey = `series:fresh:popular:p${safePage}:l${safeLimit}:v3`;
  const mem = getMem<ISeries[]>(cacheKey);
  if (mem) return mem;
  const cached = await getCachedJson<ISeries[]>(cacheKey);
  if (cached) {
    setMem(cacheKey, cached, 120);
    return cached;
  }
  try {
    const extra = safePage > 1 ? `skip=${(safePage - 1) * safeLimit}` : '';
    const items = (await getCatalog('series', 'top', extra)).slice(0, safeLimit).map(normalizeMeta);
    setMem(cacheKey, items, 120);
    await setCachedJson(cacheKey, items, 120);
    return items;
  } catch (error) {
    console.warn(`[Series] Popular feed unavailable (page ${safePage}):`, error);
    return [];
  }
}

export async function getLatestSeries(limit = 20): Promise<ISeries[]> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit) || 20));
  const year = new Date().getUTCFullYear();
  const cacheKey = `series:fresh:latest:${year}:l${safeLimit}:v3`;
  const mem = getMem<ISeries[]>(cacheKey);
  if (mem) return mem;
  const cached = await getCachedJson<ISeries[]>(cacheKey);
  if (cached) {
    setMem(cacheKey, cached, 120);
    return cached;
  }
  try {
    const items = (await getLatestCatalog('series')).slice(0, safeLimit).map(normalizeMeta);
    setMem(cacheKey, items, 120);
    await setCachedJson(cacheKey, items, 120);
    return items;
  } catch (error) {
    console.warn('[Series] Latest feed unavailable:', error);
    return [];
  }
}

export async function searchSeries(query = '', genre = '', sortBy = 'rating', minRating = 0, page = 1): Promise<ISeries[]> {
  const q = query.trim();
  if (!q && (!genre || genre === 'All')) return [];

  try {
    const skip = Math.max(0, (Math.floor(page) - 1) * 24);
    const filter = q ? `search=${encodeURIComponent(q)}` : `genre=${encodeURIComponent(genre)}`;
    const extra = skip ? `${filter}&skip=${skip}` : filter;
    const metas = await getCatalog('series', 'top', extra);
    const items = metas.map(normalizeMeta).filter((s) => (s.rating || 0) >= minRating);
    if (sortBy === 'year') items.sort((a, b) => String(b.year).localeCompare(String(a.year)));
    else if (sortBy === 'title') items.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'rating') items.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return items.slice(0, 24);
  } catch (error) {
    console.warn('[Series] Live search unavailable:', error);
    return q ? searchSeriesFromDb(q, genre, sortBy, minRating, page, 24) : [];
  }
}

export async function fetchSeriesDetails(id: string): Promise<ISeries | null> {
  const memKey = `series:detail:${id}`;
  const mem = getMem<ISeries>(memKey);
  if (mem) return mem;

  const local = await getSeriesByIdFromDb(id);
  if (local?.episodes?.length && local?.tmdbId && !hasDuplicateEpisodes(local.episodes)) {
    setMem(memKey, local, 300);
    return local;
  }
  console.log(`[Series] ℹ️ "${id}" needs enrichment (episodes/TMDB ID). Fetching from Cinemeta...`);
  try {
    const res = await fetch(`${CINEMETA_URL}/meta/series/${id}.json`);
    if (!res.ok) return local;
    const m = (await res.json()).meta;
    if (!m?.id || !m?.name) return local;
    const seen = new Set<string>();
    const episodes: IEpisode[] = [];
    for (const v of m.videos || []) {
      const season = Number(v.season ?? v.seasonNum ?? 1);
      const episode = Number(v.episode ?? v.number ?? 1);
      if (season <= 0 || episode <= 0 || seen.has(`${season}:${episode}`)) continue;
      seen.add(`${season}:${episode}`);
      episodes.push({ id: v.id || `${m.id}:${season}:${episode}`, season, episode, title: v.name || v.title || `Episode ${episode}`, overview: v.overview || v.description || '', thumbnail: v.thumbnail || null });
    }
    episodes.sort((a, b) => a.season !== b.season ? a.season - b.season : a.episode - b.episode);
    const tmdbId = m.moviedb_id || m.tmdb_id || local?.tmdbId || undefined;
    const seriesDoc: ISeries = {
      id: m.id,
      title: m.name,
      year: m.releaseInfo || m.year || (local?.year || ''),
      overview: m.description || (local?.overview || ''),
      poster: m.poster || (local?.poster || null),
      backdrop: m.background || m.poster || (local?.backdrop || null),
      rating: m.imdbRating ? parseFloat(m.imdbRating) : (local?.rating || 0),
      genres: Array.isArray(m.genres) ? m.genres : (local?.genres || []),
      seasonsCount: episodes.reduce((max, ep) => Math.max(max, ep.season), local?.seasonsCount || 1),
      episodes: episodes.length > 0 ? episodes : (local?.episodes || []),
      tmdbId,
      cast: Array.isArray(m.cast) ? m.cast : (local?.cast || [])
    };
    await saveDiscoveredSeriesToDb([seriesDoc]);
    setMem(memKey, seriesDoc, 300);
    return seriesDoc;
  } catch (err: any) {
    console.warn(`[Series] ⚠️ Failed to fetch details for ${id}:`, err.message);
    return local;
  }
}

export {
  getTrendingSeriesFromDb,
  getPopularSeriesFromDb,
  searchSeriesFromDb,
  getSeriesByIdFromDb,
  saveDiscoveredSeriesToDb,
};
