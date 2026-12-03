'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Flame, Trophy, Tv, Clapperboard, Compass, Film } from 'lucide-react';
import { ISeries } from '@/lib/types';
import { NetflixSubNav } from '@/components/common/NetflixSubNav';
import { NetflixRow, RowMediaItem } from '@/components/home/NetflixRow';
import { SeriesCard } from './SeriesCard';
import { MovieHero } from '@/components/movies/MovieHero';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useCatalogRefresh } from '@/hooks/useCatalogRefresh';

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
}

export function SeriesExplorer({ initialTrending, initialPopular, initialLatest }: Props) {
  useCatalogRefresh();
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [sortBy, setSortBy] = useState('rating');
  const [viewMode, setViewMode] = useState<'rows' | 'grid'>('rows');
  const [results, setResults] = useState<ISeries[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);

  const [dramaSeries, setDramaSeries] = useState<ISeries[]>([]);
  const [actionSeries, setActionSeries] = useState<ISeries[]>([]);
  const [comedySeries, setComedySeries] = useState<ISeries[]>([]);
  const [crimeSeries, setCrimeSeries] = useState<ISeries[]>([]);
  const [animationSeries, setAnimationSeries] = useState<ISeries[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const loadShelf = (genre: string, setter: (v: ISeries[]) => void) => {
      fetch(`/api/series/search?genre=${encodeURIComponent(genre)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .then((d) => setter(d.results || []))
        .catch(() => {});
    };

    loadShelf('Drama', setDramaSeries);
    loadShelf('Action', setActionSeries);
    loadShelf('Comedy', setComedySeries);
    loadShelf('Crime', setCrimeSeries);
    loadShelf('Animation', setAnimationSeries);

    return () => controller.abort();
  }, []);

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
      const params = new URLSearchParams();
      if (selectedGenre !== 'All') params.set('genre', selectedGenre);
      if (sortBy) params.set('sortBy', sortBy);

      fetch(`/api/series/search?${params.toString()}`, { signal })
        .then((r) => {
          if (!r.ok) throw new Error('Failed to load series');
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
    [selectedGenre, sortBy, viewMode]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadFiltered(controller.signal);
    return () => controller.abort();
  }, [loadFiltered]);

  const toRowItems = (seriesList: ISeries[]): RowMediaItem[] =>
    seriesList.map((s) => ({
      id: String(s.id),
      type: 'series',
      title: s.title,
      poster: s.poster,
      backdrop: s.backdrop,
      rating: s.rating,
      year: String(s.year || '').substring(0, 4),
    }));

  const heroSeries = initialLatest[0] || initialTrending[0] || initialPopular[0];
  const top10 = initialPopular.slice(0, 10);
  const isFiltered = selectedGenre !== 'All' || viewMode === 'grid';
  const displayedCount = isFiltered ? results.length : new Set([...initialTrending, ...initialPopular, ...initialLatest].map((s) => s.id)).size;

  return (
    <div>
      <NetflixSubNav
        title="TV Shows"
        genres={SERIES_GENRES}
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#fff' }}>
              {selectedGenre === 'All' ? 'All TV Shows' : `${selectedGenre} Series`}
            </h2>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {results.length} titles found
            </span>
          </div>

          {isLoading ? (
            <LoadingSpinner label="Loading TV shows..." />
          ) : fetchError ? (
            <EmptyState
              title="Unable to load TV shows"
              message="There was a problem loading this selection. Try again or clear filters."
              onReset={() => loadFiltered()}
            />
          ) : results.length === 0 ? (
            <EmptyState
              title="No TV series found"
              message={`No TV shows found for ${selectedGenre}. Try selecting another genre.`}
              onReset={() => {
                setSelectedGenre('All');
                setViewMode('rows');
              }}
            />
          ) : (
            <div className="media-poster-grid">
              {results.map((s) => (
                <SeriesCard key={s.id} series={s} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {heroSeries && <MovieHero series={heroSeries} badgeText="FEATURED SERIES" />}

          {initialTrending.length > 0 && (
            <NetflixRow
              title="Trending Recent TV Shows"
              icon={<Flame size={20} color="var(--accent-text)" />}
              items={toRowItems(initialTrending)}
            />
          )}

          {initialLatest.length > 0 && (
            <NetflixRow title="Latest TV Shows" items={toRowItems(initialLatest)} />
          )}

          {initialPopular.length > 0 && (
            <NetflixRow title="Popular TV Shows" items={toRowItems(initialPopular)} />
          )}

          {top10.length > 0 && (
            <NetflixRow
              title="Top 10 Popular TV Shows"
              icon={<Trophy size={20} color="var(--status-rating)" />}
              items={toRowItems(top10)}
              isTop10
            />
          )}

          {dramaSeries.length > 0 && (
            <NetflixRow
              title="Binge-Worthy TV Dramas"
              icon={<Film size={20} color="var(--accent-text)" />}
              items={toRowItems(dramaSeries)}
            />
          )}

          {actionSeries.length > 0 && (
            <NetflixRow
              title="Action & Sci-Fi Television"
              icon={<Compass size={20} color="var(--accent-text)" />}
              items={toRowItems(actionSeries)}
            />
          )}

          {crimeSeries.length > 0 && (
            <NetflixRow
              title="Crime, Heists & Mystery Shows"
              icon={<Clapperboard size={20} color="var(--accent-text)" />}
              items={toRowItems(crimeSeries)}
            />
          )}

          {comedySeries.length > 0 && (
            <NetflixRow
              title="Comedy Series & Sitcoms"
              icon={<Tv size={20} color="var(--accent-text)" />}
              items={toRowItems(comedySeries)}
            />
          )}

          {animationSeries.length > 0 && (
            <NetflixRow
              title="Anime & Animated Series"
              icon={<Film size={20} color="var(--accent-text)" />}
              items={toRowItems(animationSeries)}
            />
          )}
        </>
      )}
    </div>
  );
}

export default SeriesExplorer;
