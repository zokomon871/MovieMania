export type CatalogSortBy = 'rating' | 'year' | 'title';

export function clampInt(raw: string | null | undefined, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(num)));
}

export function clampFloat(raw: string | null | undefined, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function sanitizeSearchQuery(raw: string | null | undefined, maxLength = 80): string {
  if (!raw) return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeGenreFilter(raw: string | null | undefined): string {
  if (!raw) return '';
  const cleaned = raw.replace(/[^a-zA-Z0-9\s&-]/g, '').trim().slice(0, 40);
  return cleaned === 'All' ? '' : cleaned;
}

export function parseCatalogSortBy(raw: string | null | undefined): CatalogSortBy {
  if (raw === 'year' || raw === 'title') return raw;
  return 'rating';
}

export function sanitizeMediaId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim();
  if (!/^[a-zA-Z0-9:_-]{2,48}$/.test(cleaned)) return null;
  return cleaned;
}
