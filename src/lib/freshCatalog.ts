import { getCircuitBreaker } from '../infra/circuitBreaker.ts';

type CatalogType = 'movie' | 'series';

export interface CinemetaMeta {
  id?: string;
  name?: string;
  title?: string;
  releaseInfo?: string;
  year?: string | number;
  poster?: string;
  background?: string;
  description?: string;
  imdbRating?: string | number;
  genres?: string[];
  moviedb_id?: string | number;
  tmdb_id?: string | number;
}

const BASE_URL = 'https://v3-cinemeta.strem.io/catalog';
const CACHE_MS = 2 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;
const catalogCache = new Map<string, { items: CinemetaMeta[]; expires: number }>();
const inFlight = new Map<string, Promise<CinemetaMeta[]>>();
const cinemetaBreaker = getCircuitBreaker('cinemeta', {
  failureThreshold: 4,
  errorRateThreshold: 0.5,
  cooldownMs: 45_000,
});

function releaseYear(meta: CinemetaMeta): number {
  const match = String(meta.releaseInfo || meta.year || '').match(/(?:19|20)\d{2}/);
  return match ? Number(match[0]) : 0;
}

export async function getCatalog(
  type: CatalogType,
  catalog: 'top' | 'year',
  extra = ''
): Promise<CinemetaMeta[]> {
  const key = `${type}:${catalog}:${extra}`;
  const cached = catalogCache.get(key);
  if (cached && cached.expires > Date.now()) return cached.items;
  const existing = inFlight.get(key);
  if (existing) return existing;

  const request = (async () => {
    const suffix = extra ? `/${extra}` : '';
    const items = await cinemetaBreaker.execute(async () => {
      const response = await fetch(`${BASE_URL}/${type}/${catalog}${suffix}.json`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error(`Cinemeta ${type}/${catalog}: ${response.status}`);
      const body = await response.json();
      if (!Array.isArray(body.metas)) throw new Error('Cinemeta returned an invalid catalog');
      return body.metas.filter((meta: CinemetaMeta) => meta?.id && (meta.name || meta.title));
    });
    if (items.length > 0) {
      if (catalogCache.size >= MAX_CACHE_ENTRIES) {
        const oldest = catalogCache.keys().next().value;
        if (oldest) catalogCache.delete(oldest);
      }
      catalogCache.set(key, { items, expires: Date.now() + CACHE_MS });
    }
    return items;
  })().finally(() => inFlight.delete(key));

  inFlight.set(key, request);
  return request;
}

export async function getLatestCatalog(type: CatalogType): Promise<CinemetaMeta[]> {
  const year = new Date().getUTCFullYear();
  const current = await getCatalog(type, 'year', `genre=${year}`);
  if (current.length >= 20) return current;
  const previous = await getCatalog(type, 'year', `genre=${year - 1}`);
  const seen = new Set(current.map((item) => item.id));
  return [...current, ...previous.filter((item) => !seen.has(item.id))];
}

/** A key-free trending proxy: currently popular titles released in the last two calendar years. */
export function recentPopular(metas: CinemetaMeta[], limit = 20): CinemetaMeta[] {
  const currentYear = new Date().getUTCFullYear();
  const minYear = currentYear - 1;
  return metas.filter((meta) => {
    const year = releaseYear(meta);
    return year >= minYear && year <= currentYear;
  }).slice(0, limit);
}
