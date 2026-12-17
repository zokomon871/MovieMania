import { ISeries, IEpisode } from './types';
import {
  getTrendingSeriesFromDb,
  getPopularSeriesFromDb,
  searchSeriesFromDb,
  getSeriesByIdFromDb,
  saveDiscoveredSeriesToDb,
} from './seriesDb';
import { getCatalog, getLatestCatalog, getUpcomingCatalog, recentPopular } from './freshCatalog';
import { loadWithMultiTierCache } from './multiTierCache';
import { getCircuitBreaker } from '@/infra/circuitBreaker';

const CINEMETA_URL = 'https://v3-cinemeta.strem.io';
const cinemetaBreaker = getCircuitBreaker('cinemeta');

const normalizeMeta = (s: any): ISeries => ({
  id: s.id,
  title: s.name || s.title || 'Untitled',
  year: s.releaseInfo || s.year || '',
  overview: s.description || '',
  poster: s.poster || null,
  backdrop: s.background || s.poster || null,
  rating: s.imdbRating ? parseFloat(s.imdbRating) : 0,
  genres: Array.isArray(s.genres) ? s.genres : [],
  seasonsCount: 1,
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
  try {
    return await loadWithMultiTierCache<ISeries[]>({
      key: `series:v4:trending:l${safeLimit}`,
      ttlSec: 300,
      staleTtlSec: 3600,
      isUsable: (items) => Array.isArray(items) && items.length > 0,
      loader: async () => {
        const items = recentPopular(await getCatalog('series', 'top'), safeLimit).map(normalizeMeta);
        if (items.length > 0) {
          saveDiscoveredSeriesToDb(items).catch(() => {});
        }
        return items;
      },
      fallback: () => getTrendingSeriesFromDb(safeLimit),
    });
  } catch (error) {
    console.warn('[Series] Trending feed unavailable:', error);
    return getTrendingSeriesFromDb(safeLimit).catch(() => []);
  }
}

function isReleasedSeriesYear(s: ISeries): boolean {
  const year = new Date().getUTCFullYear();
  const match = String(s.year || '').match(/(?:19|20)\d{2}/);
  const y = match ? Number(match[0]) : 0;
  return y > 0 && y <= year;
}

export async function getPopularSeries(page = 1, limit = 20): Promise<ISeries[]> {
  const safePage = Math.max(1, Math.min(100, Math.floor(page) || 1));
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit) || 20));
  try {
    return await loadWithMultiTierCache<ISeries[]>({
      key: `series:v5:popular:p${safePage}:l${safeLimit}`,
      ttlSec: 300,
      staleTtlSec: 3600,
      isUsable: (items) => Array.isArray(items) && items.length > 0,
      loader: async () => {
        const extra = safePage > 1 ? `skip=${(safePage - 1) * safeLimit}` : '';
        const items = (await getCatalog('series', 'top', extra))
          .map(normalizeMeta)
          .filter(isReleasedSeriesYear)
          .slice(0, safeLimit);
        if (items.length > 0 && safePage === 1) {
          saveDiscoveredSeriesToDb(items).catch(() => {});
        }
        return items;
      },
      fallback: async () => (await getPopularSeriesFromDb(safePage, safeLimit * 2)).filter(isReleasedSeriesYear).slice(0, safeLimit),
    });
  } catch (error) {
    console.warn(`[Series] Popular feed unavailable (page ${safePage}):`, error);
    return getPopularSeriesFromDb(safePage, safeLimit * 2)
      .then((items) => items.filter(isReleasedSeriesYear).slice(0, safeLimit))
      .catch(() => []);
  }
}

export async function getLatestSeries(limit = 20): Promise<ISeries[]> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit) || 20));
  const year = new Date().getUTCFullYear();
  const isReleasedSeries = (s: ISeries) => {
    const match = String(s.year || '').match(/(?:19|20)\d{2}/);
    const y = match ? Number(match[0]) : 0;
    return y > 0 && y <= year;
  };
  try {
    return await loadWithMultiTierCache<ISeries[]>({
      key: `series:v5:latest:${year}:l${safeLimit}`,
      ttlSec: 300,
      staleTtlSec: 3600,
      isUsable: (items) => Array.isArray(items) && items.length > 0,
      loader: async () => {
        const items = (await getLatestCatalog('series')).slice(0, safeLimit).map(normalizeMeta).filter(isReleasedSeries);
        if (items.length > 0) {
          saveDiscoveredSeriesToDb(items).catch(() => {});
        }
        return items;
      },
      fallback: async () => (await searchSeriesFromDb('', '', 'year', 0, 1, safeLimit * 2)).filter(isReleasedSeries).slice(0, safeLimit),
    });
  } catch (error) {
    console.warn('[Series] Latest feed unavailable:', error);
    return searchSeriesFromDb('', '', 'year', 0, 1, safeLimit * 2)
      .then((items) => items.filter(isReleasedSeries).slice(0, safeLimit))
      .catch(() => []);
  }
}

export async function getUpcomingSeries(limit = 20): Promise<ISeries[]> {
  const safeLimit = Math.max(1, Math.min(40, Math.floor(limit) || 20));
  const year = new Date().getUTCFullYear();
  try {
    return await loadWithMultiTierCache<ISeries[]>({
      key: `series:v4:upcoming:${year}:l${safeLimit}`,
      ttlSec: 300,
      staleTtlSec: 3600,
      isUsable: (items) => Array.isArray(items) && items.length > 0,
      loader: async () => {
        const items = (await getUpcomingCatalog('series', safeLimit)).map(normalizeMeta);
        if (items.length > 0) {
          saveDiscoveredSeriesToDb(items).catch(() => {});
        }
        return items;
      },
      fallback: () => searchSeriesFromDb('', '', 'year', 0, 1, safeLimit),
    });
  } catch (error) {
    console.warn('[Series] Upcoming feed unavailable:', error);
    return searchSeriesFromDb('', '', 'year', 0, 1, safeLimit).catch(() => []);
  }
}

function sortAndSliceSeries(items: ISeries[], sortBy: string, minRating: number): ISeries[] {
  const filtered = items.filter((s) => (s.rating || 0) >= minRating);
  if (sortBy === 'year') {
    filtered.sort((a, b) => String(b.year).localeCompare(String(a.year)));
  } else if (sortBy === 'title') {
    filtered.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }
  return filtered.slice(0, 24);
}

export async function searchSeries(
  query = '',
  genre = '',
  sortBy = 'rating',
  minRating = 0,
  page = 1
): Promise<ISeries[]> {
  const q = query.trim();
  const normalizedGenre = genre === 'All' ? '' : genre.trim();
  const safePage = Math.max(1, Math.min(50, Math.floor(page) || 1));

  if (!q && !normalizedGenre) {
    return getPopularSeries(safePage, 24);
  }

  const cacheKey = `series:v4:search:q=${encodeURIComponent(q.toLowerCase())}:g=${encodeURIComponent(normalizedGenre.toLowerCase())}:s=${sortBy}:r=${minRating}:p=${safePage}`;

  try {
    return await loadWithMultiTierCache<ISeries[]>({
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
          getCatalog('series', 'top', extra),
          normalizedGenre && !q
            ? searchSeriesFromDb('', normalizedGenre, sortBy, minRating, safePage, 24).catch(() => [])
            : Promise.resolve([] as ISeries[]),
        ]);

        const merged = new Map<string, ISeries>();
        for (const item of liveMetas.map(normalizeMeta)) {
          merged.set(String(item.id), item);
        }
        for (const dbItem of dbItems) {
          if (!merged.has(String(dbItem.id))) {
            merged.set(String(dbItem.id), dbItem);
          }
        }
        return sortAndSliceSeries(Array.from(merged.values()), sortBy, minRating);
      },
      fallback: () => searchSeriesFromDb(q, normalizedGenre, sortBy, minRating, safePage, 24),
    });
  } catch (error) {
    console.warn('[Series] Live search unavailable, querying DB fallback:', error);
    return searchSeriesFromDb(q, normalizedGenre, sortBy, minRating, safePage, 24).catch(() => []);
  }
}

export async function fetchSeriesDetails(id: string): Promise<ISeries | null> {
  const safeId = id.trim();
  const cacheKey = `series:v4:detail:${safeId}`;

  return loadWithMultiTierCache<ISeries | null>({
    key: cacheKey,
    ttlSec: 300,
    staleTtlSec: 86400,
    isUsable: (item) => Boolean(item && item.id),
    loader: async () => {
      const local = await getSeriesByIdFromDb(safeId).catch(() => null);
      if (local?.episodes?.length && local?.tmdbId && !hasDuplicateEpisodes(local.episodes)) {
        return local;
      }

      try {
        const m = await cinemetaBreaker.execute(async () => {
          const res = await fetch(`${CINEMETA_URL}/meta/series/${encodeURIComponent(safeId)}.json`, {
            signal: AbortSignal.timeout(4500),
          });
          if (!res.ok) throw new Error(`Cinemeta series HTTP ${res.status}`);
          const data = await res.json();
          return data?.meta ?? null;
        });

        if (!m?.id || !m?.name) return local;

        const seen = new Set<string>();
        const episodes: IEpisode[] = [];
        for (const v of m.videos || []) {
          const season = Number(v.season ?? v.seasonNum ?? 1);
          const episode = Number(v.episode ?? v.number ?? 1);
          if (season <= 0 || episode <= 0 || seen.has(`${season}:${episode}`)) continue;
          seen.add(`${season}:${episode}`);
          episodes.push({
            id: v.id || `${m.id}:${season}:${episode}`,
            season,
            episode,
            title: v.name || v.title || `Episode ${episode}`,
            overview: v.overview || v.description || '',
            thumbnail: v.thumbnail || null,
          });
        }
        episodes.sort((a, b) => (a.season !== b.season ? a.season - b.season : a.episode - b.episode));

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
          cast: Array.isArray(m.cast) ? m.cast : (local?.cast || []),
        };

        await saveDiscoveredSeriesToDb([seriesDoc]).catch(() => {});
        return seriesDoc;
      } catch (err: any) {
        console.warn(`[Series] Failed to fetch details for ${safeId}:`, err?.message || err);
        return local;
      }
    },
    fallback: () => getSeriesByIdFromDb(safeId).catch(() => null),
  }).catch(() => getSeriesByIdFromDb(safeId).catch(() => null));
}

export {
  getTrendingSeriesFromDb,
  getPopularSeriesFromDb,
  searchSeriesFromDb,
  getSeriesByIdFromDb,
  saveDiscoveredSeriesToDb,
};
