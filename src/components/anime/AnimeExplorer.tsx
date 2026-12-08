'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Flame, Trophy, Film, Sparkles, Compass } from 'lucide-react';
import { ITMDBMovie, ISeries } from '@/lib/types';
import { NetflixSubNav } from '@/components/common/NetflixSubNav';
import { NetflixRow, RowMediaItem } from '@/components/home/NetflixRow';
import { MovieCard } from '@/components/movies/MovieCard';
import { SeriesCard } from '@/components/series/SeriesCard';
import { MovieHero } from '@/components/movies/MovieHero';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

const ANIME_GENRES = ['All', 'Action', 'Adventure', 'Fantasy', 'Comedy', 'Drama', 'Sci-Fi', 'Romance'];

interface Props {
  initialMovies: ITMDBMovie[];
  initialSeries: ISeries[];
}

export function AnimeExplorer({ initialMovies, initialSeries }: Props) {
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [sortBy, setSortBy] = useState('rating');
  const [viewMode, setViewMode] = useState<'rows' | 'grid'>('rows');
  const [results, setResults] = useState<(ITMDBMovie | ISeries)[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const g = params.get('genre');
    const s = params.get('sort');
    const v = params.get('view');
    if (g && ANIME_GENRES.includes(g)) setSelectedGenre(g);
    if (s === 'rating' || s === 'year' || s === 'title') setSortBy(s);
    if (v === 'grid' || v === 'rows') setViewMode(v);
  }, []);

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

  const actionAnime = useMemo(
    () =>
      initialSeries.filter(
        (s) => !s.genres?.length || s.genres.some((g) => g.toLowerCase().includes('action'))
      ),
    [initialSeries]
  );

  const fantasyAnime = useMemo(
    () =>
      initialSeries.filter((s) =>
        s.genres?.some((g) => /fantasy|adventure|sci-fi/i.test(g))
      ),
    [initialSeries]
  );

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
      const params = new URLSearchParams({ genre: 'Animation' });
      if (sortBy) params.set('sortBy', sortBy);

      Promise.all([
        fetch(`/api/series/search?${params.toString()}`, { signal }).then((r) =>
          r.ok ? r.json() : { results: [] }
        ),
        fetch(`/api/movies/search?${params.toString()}`, { signal }).then((r) =>
          r.ok ? r.json() : { results: [] }
        ),
      ])
        .then(([seriesRes, moviesRes]) => {
          const combined: (ITMDBMovie | ISeries)[] = [
            ...(seriesRes.results || []),
            ...(moviesRes.results || []),
          ];

          const filtered =
            selectedGenre === 'All'
              ? combined
              : combined.filter((item: any) => {
                  const genres: string[] = item.genres || [];
                  const overview: string = item.overview || '';
                  return (
                    genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase()) ||
                    overview.toLowerCase().includes(selectedGenre.toLowerCase())
                  );
                });

          setResults(filtered);
        })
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

  const toRowItems = (itemsList: (ITMDBMovie | ISeries)[]): RowMediaItem[] =>
    itemsList.map((item: any) => ({
      id: String(item.id),
      type: item.seasonsCount !== undefined || item.episodes !== undefined ? 'series' : 'movie',
      title: item.title,
      poster: item.poster || item.poster_path,
      backdrop: item.backdrop || item.backdrop_path,
      rating: item.rating || item.vote_average,
      year: String(item.year || item.release_date || '').substring(0, 4),
    }));

  const heroAnimeSeries = initialSeries[0];
  const heroAnimeMovie = !heroAnimeSeries ? initialMovies[0] : undefined;
  const top10Series = initialSeries.slice(0, 10);
  const moreAnimatedSeries = initialSeries.slice(10);
  const isFiltered = selectedGenre !== 'All' || viewMode === 'grid';
  const displayedCount = isFiltered ? results.length : initialMovies.length + initialSeries.length;

  return (
    <div>
      <NetflixSubNav
        title="Anime & Animation"
        genres={ANIME_GENRES}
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
              {selectedGenre === 'All' ? 'All Anime & Animation' : `${selectedGenre} Anime & Animation`}
            </h2>
            <span className="explorer-results-count">{results.length} titles found</span>
          </div>

          {isLoading ? (
            <LoadingSpinner label="Loading animated titles..." />
          ) : fetchError ? (
            <EmptyState
              title="Unable to load anime"
              message="There was a problem loading this selection. Try again."
              onReset={() => loadFiltered()}
            />
          ) : results.length === 0 ? (
            <EmptyState
              title="No anime found"
              message={`No animated titles found for ${selectedGenre}. Try selecting another genre.`}
              onReset={() => {
                setSelectedGenre('All');
                setViewMode('rows');
              }}
            />
          ) : (
            <div className="media-poster-grid">
              {results.map((item: any) => {
                const isSeries = item.seasonsCount !== undefined || item.episodes !== undefined;
                return isSeries ? (
                  <SeriesCard key={item.id} series={item} />
                ) : (
                  <MovieCard key={item.id} movie={item} />
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          <MovieHero
            series={heroAnimeSeries}
            movie={heroAnimeMovie}
            badgeText="FEATURED ANIMATION"
          />

          {top10Series.length > 0 && (
            <NetflixRow
              title="Top 10 Animated Shows"
              icon={<Trophy size={20} color="var(--status-rating)" />}
              items={toRowItems(top10Series)}
              isTop10
            />
          )}

          {actionAnime.length > 0 && (
            <NetflixRow
              title="Action & Adventure Picks"
              icon={<Sparkles size={20} color="var(--accent-text)" />}
              items={toRowItems(actionAnime)}
            />
          )}

          {initialMovies.length > 0 && (
            <NetflixRow
              title="Top Rated Animated Films"
              icon={<Film size={20} color="var(--accent-text)" />}
              items={toRowItems(initialMovies)}
            />
          )}

          {fantasyAnime.length > 0 && (
            <NetflixRow
              title="Fantasy & Sci-Fi Animation"
              icon={<Compass size={20} color="var(--accent-text)" />}
              items={toRowItems(fantasyAnime)}
            />
          )}

          {moreAnimatedSeries.length > 0 && (
            <NetflixRow
              title="More Popular Animation"
              icon={<Flame size={20} color="var(--accent-text)" />}
              items={toRowItems(moreAnimatedSeries)}
            />
          )}
        </>
      )}
    </div>
  );
}

export default AnimeExplorer;
