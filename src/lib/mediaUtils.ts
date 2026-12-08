export type VODServer =
  | 'modiplay'
  | 'iqsmart'
  | 'vidsrc'
  | 'vidlink'
  | 'cinesrc'
  | 'hdplay4u'
  | 'vidout';

function padTwo(val: number): string {
  return String(Math.max(1, Math.floor(val) || 1)).padStart(2, '0');
}

function getServerIqKey(): string {
  if (typeof window !== 'undefined') return '';
  return process.env.IQSMART_EMBED_KEY?.trim() || '';
}

function buildIqSmartUrl(kind: 'movie' | 'tv', target: string | number, iqKey: string): string {
  const base = `https://streams.iqsmartgames.com/embed/${kind}/${target}`;
  return iqKey ? `${base}?key=${encodeURIComponent(iqKey)}` : base;
}

export function getMovieStreamUrls(
  id: string | number,
  tmdbId?: string | number
): Record<VODServer, string> {
  const hasNumericTmdb = tmdbId && !String(tmdbId).startsWith('tt');
  const numericId = hasNumericTmdb ? tmdbId : !String(id).startsWith('tt') ? id : undefined;
  const iqKey = getServerIqKey();
  const iqUrl = buildIqSmartUrl('movie', id, iqKey);
  const imdbId = String(id).startsWith('tt') ? String(id) : undefined;
  const hdPlayTarget = imdbId || `tmdb-${numericId || id}`;

  return {
    // Modiplay strictly expects a numeric TMDB ID. If only an IMDb ID (tt...) is available,
    // fallback gracefully to AutoEmbed 2 (iqsmart) so Modiplay does NOT default to "The Mask".
    modiplay: numericId
      ? `https://rozgarlelo.modiplay.xyz/embed/tmdb/movie?id=${numericId}`
      : iqUrl,
    iqsmart: iqUrl,
    vidsrc: `https://vidsrc.mov/embed/movie/${id}`,
    vidlink: `https://vidlink.pro/movie/${numericId || id}?primaryColor=ffd200`,
    cinesrc: `https://cinesrc.st/embed/movie/${numericId || id}?autoplay=true`,
    hdplay4u: `https://hdplay4u.tv/watch/${hdPlayTarget}?embed=1`,
    vidout: `https://vidout.pages.dev/movie/${imdbId || numericId || id}`,
  };
}

export function getSeriesStreamUrls(
  id: string,
  season = 1,
  episode = 1,
  tmdbId?: string | number
): Record<VODServer, string> {
  const hasNumericTmdb = tmdbId && !String(tmdbId).startsWith('tt');
  const numericId = hasNumericTmdb ? tmdbId : !String(id).startsWith('tt') ? id : undefined;
  const tvId = numericId || id;
  const iqKey = getServerIqKey();
  const iqUrl = buildIqSmartUrl('tv', `${tvId}/${season}/${episode}`, iqKey);
  const imdbId = String(id).startsWith('tt') ? String(id) : undefined;
  const hdPlaySeriesTarget = imdbId || `tmdb-tv-${tvId}`;

  return {
    modiplay: numericId
      ? `https://rozgarlelo.modiplay.xyz/embed/tmdb/tv?id=${numericId}&s=${season}&e=${episode}`
      : iqUrl,
    iqsmart: iqUrl,
    vidsrc: `https://vidsrc.mov/embed/tv/${id}/${season}/${episode}`,
    vidlink: `https://vidlink.pro/tv/${numericId || id}/${season}/${episode}?primaryColor=ffd200`,
    cinesrc: `https://cinesrc.st/embed/tv/${tvId}?s=${season}&e=${episode}&autoplay=true&autonext=false`,
    hdplay4u: `https://hdplay4u.tv/series/${hdPlaySeriesTarget}/s-${padTwo(season)}/ep-${padTwo(episode)}?embed=1`,
    vidout: `https://vidout.pages.dev/tv/${imdbId || tvId}/s${season}/e${episode}`,
  };
}

export function getStreamEmbedUrl(
  id: string | number,
  server: VODServer = 'modiplay',
  tmdbId?: string | number
): string {
  return getMovieStreamUrls(id, tmdbId)[server];
}

export function getSeriesStreamEmbedUrl(
  id: string,
  season = 1,
  episode = 1,
  server: VODServer = 'modiplay',
  tmdbId?: string | number
): string {
  return getSeriesStreamUrls(id, season, episode, tmdbId)[server];
}

export const FALLBACK_POSTER = '/media/fallback-poster.svg';
export const FALLBACK_SPORTS_BACKDROP = '/media/sports-backdrop.svg';

export function getImageUrl(path: string | null, size: 'w500' | 'original' = 'w500'): string {
  if (!path) return FALLBACK_POSTER;
  if (path.startsWith('/media/')) return path;
  if (path.startsWith('http')) return path;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export function formatRating(val: unknown): string {
  if (val === null || val === undefined || val === '') return 'NR';
  const num = typeof val === 'number' ? val : parseFloat(String(val));
  return !isNaN(num) && num > 0 ? num.toFixed(1) : 'NR';
}

export function formatYear(val: unknown): string {
  if (!val) return 'N/A';
  return String(val).substring(0, 4) || 'N/A';
}
