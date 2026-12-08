'use client';

import React, { useState, useEffect, useCallback, ReactNode } from 'react';
import { Flame, Trophy } from 'lucide-react';
import { ITMDBMovie, ISeries } from '@/lib/types';
import { CatalogGenreShelf } from '@/lib/catalogShelves';
import { NetflixSubNav } from '@/components/common/NetflixSubNav';
import { NetflixRow, RowMediaItem } from '@/components/home/NetflixRow';
import { MovieCard } from '@/components/movies/MovieCard';
import { SeriesCard } from '@/components/series/SeriesCard';
import { MovieHero } from '@/components/movies/MovieHero';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useCatalogRefresh } from '@/hooks/useCatalogRefresh';

type CatalogItem = ITMDBMovie | ISeries;

interface CatalogExplorerProps {
  kind: 'movie' | 'series';
  pageTitle: string;
  genres: string[];
  heroMovie?: ITMDBMovie;
  heroSeries?: ISeries;
  heroBadgeText: string;
  initialTrending: CatalogItem[];
  initialPopular: CatalogItem[];
  initialLatest: CatalogItem[];
  initialShelves?: Array<CatalogGenreShelf<any>>;
  shelfIcon?: ReactNode;
}

function toRowItems(kind: 'movie' | 'series', list: CatalogItem[]): RowMediaItem[] {
  if (kind === 'series') {
    return (list as ISeries[]).map((s) => ({
      id: String(s.id),
      type: 'series',
      title: s.title,
      poster: s.poster,
      backdrop: s.backdrop,
      rating: s.rating,
      year: String(s.year || '').substring(0, 4),
    }));
  }
  return (list as ITMDBMovie[]).map((m) => ({
    id: String(m.id),
    type: 'movie',
    title: m.title,
    poster: m.poster_path,
    backdrop: m.backdrop_path,
    rating: m.vote_average,
    year: String(m.release_date || '').substring(0, 4),
  }));
}

export function CatalogExplorer({
  kind,
  pageTitle,
  genres,
  heroMovie,
  heroSeries,
  heroBadgeText,
  initialTrending,
  initialPopular,
  initialLatest,
  initialShelves = [],
  shelfIcon,
}: CatalogExplorerProps) {
  const { hasUpdate, refreshNow, dismissUpdate } = useCatalogRefresh();
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [sortBy, setSortBy] = useState('rating');
  const [viewMode, setViewMode] = useState<'rows' | 'grid'>('rows');
  const [results, setResults] = useState<CatalogItem[]>([]);
  const [shelves, setShelves] = useState<Array<CatalogGenreShelf<CatalogItem>>>(initialShelves);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);

  // Restore shareable explorer filters from URL cleanly on client mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const g = params.get('genre');
    const s = params.get('sort');
    const v = params.get('view');
    if (g && genres.includes(g)) setSelectedGenre(g);
    if (s === 'rating' || s === 'year' || s === 'title') setSortBy(s);
    if (v === 'grid' || v === 'rows') setViewMode(v);
  }, [genres]);

  // Persist filters back into URL search params cleanly
  useEffect(() => {
    const url = new URL(window.location.href);
    const sync = (k: string, val: string | null) => {
      if (val) url.searchParams.set(k, val);
      else url.searchParams.delete(k);
    };
    sync('genre', selectedGenre !== 'All' ? selectedGenre : null);
    sync('sort', sortBy !== 'rating' ? sortBy : null);
    sync('view', viewMode !== 'rows' ? viewMode : null);
    window.history.replaceState(null, '', url.pathname + url.search);
  }, [selectedGenre, sortBy, viewMode]);

  // Fetch aggregated shelves in ONE call only if SSR didn't supply them
  useEffect(() => {
    if (initialShelves.length > 0) return;
    const controller = new AbortController();
    fetch(`/api/catalog/shelves?kind=${kind}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.shelves)) setShelves(d.shelves);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [initialShelves.length, kind]);

  const loadFiltered = useCallback(
    (signal?: AbortSignal) => {
      if (selectedGenre === 'All' && viewMode === 'rows') {
        setResults([]);
        setIsLoading(false);
        setFetchError(false);
        return;
      }

      setIsLoading(true);
      setFetchError(false);
      const endpoint = kind === 'series' ? '/api/series/search' : '/api/movies/search';
      const params = new URLSearchParams();
      if (selectedGenre !== 'All') params.set('genre', selectedGenre);
      if (sortBy) params.set('sortBy', sortBy);

      fetch(`${endpoint}?${params.toString()}`, { signal })
        .then((r) => {
          if (!r.ok) throw new Error('Failed to load titles');
          return r.json();
        })
        .then((d) => setResults(d.results || []))
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          setFetchError(true);
          setResults([]);
        })
        .finally(() => {
          if (!signal?.aborted) setIsLoading(false);
        });
    },
    [kind, selectedGenre, sortBy, viewMode]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadFiltered(controller.signal);
    return () => controller.abort();
  }, [loadFiltered]);

  const top10 = initialPopular.slice(0, 10);
  const isFiltered = selectedGenre !== 'All' || viewMode === 'grid';
  const displayedCount = isFiltered
    ? results.length
    : new Set([...initialTrending, ...initialPopular, ...initialLatest].map((i) => i.id)).size;
  const labelPlural = kind === 'series' ? 'TV Shows' : 'Movies';

  return (
    <div>
      <NetflixSubNav
        title={pageTitle}
        genres={genres}
        selectedGenre={selectedGenre}
        onSelectGenre={setSelectedGenre}
        sortBy={sortBy}
        onSortChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        totalCount={displayedCount}
      />

      {isFiltered ? (
        <div>
          <div className="explorer-results-header">
            <h2 className="explorer-results-heading">
              {selectedGenre === 'All' ? `All ${labelPlural}` : `${selectedGenre} ${labelPlural}`}
            </h2>
            <span className="explorer-results-count">{results.length} titles found</span>
          </div>

          {isLoading ? (
            <LoadingSpinner label={`Loading ${labelPlural.toLowerCase()}...`} />
          ) : fetchError ? (
            <EmptyState
              title={`Unable to load ${labelPlural.toLowerCase()}`}
              message="There was a problem loading this selection. Try again or clear filters."
              onReset={() => loadFiltered()}
            />
          ) : results.length === 0 ? (
            <EmptyState
              title={`No ${labelPlural.toLowerCase()} found`}
              message={`No ${labelPlural.toLowerCase()} found for ${selectedGenre}. Try selecting another genre.`}
              onReset={() => {
                setSelectedGenre('All');
                setViewMode('rows');
              }}
            />
          ) : (
            <div className="media-poster-grid">
              {results.map((item) =>
                kind === 'series' ? (
                  <SeriesCard key={item.id} series={item as ISeries} />
                ) : (
                  <MovieCard key={item.id} movie={item as ITMDBMovie} />
                )
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          {(heroMovie || heroSeries) && (
            <MovieHero movie={heroMovie} series={heroSeries} badgeText={heroBadgeText} />
          )}

          {initialTrending.length > 0 && (
            <NetflixRow
              title={`Trending Recent ${labelPlural}`}
              icon={<Flame size={20} color="var(--accent-text)" />}
              items={toRowItems(kind, initialTrending)}
            />
          )}

          {initialLatest.length > 0 && (
            <NetflixRow title={`Latest ${labelPlural}`} items={toRowItems(kind, initialLatest)} />
          )}

          {top10.length > 0 && (
            <NetflixRow
              title={`Top 10 Popular ${labelPlural}`}
              icon={<Trophy size={20} color="var(--status-rating)" />}
              items={toRowItems(kind, top10)}
              isTop10
            />
          )}

          {shelves
            .filter((shelf) => shelf.items.length > 0)
            .map((shelf) => (
              <NetflixRow
                key={shelf.genre}
                title={shelf.title}
                icon={shelfIcon}
                items={toRowItems(kind, shelf.items)}
              />
            ))}
        </>
      )}

      {hasUpdate && (
        <div className="catalog-update-toast" role="status" aria-live="polite">
          <span>New catalog updates ready</span>
          <div style={{ display: 'inline-flex', gap: '6px' }}>
            <button type="button" onClick={refreshNow} className="catalog-update-btn">
              Refresh
            </button>
            <button
              type="button"
              onClick={dismissUpdate}
              aria-label="Dismiss catalog update notice"
              className="modal-close-btn"
              style={{ width: '36px', height: '36px' }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
