'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Flame, Trophy, Film, Clapperboard, Compass } from 'lucide-react';
import { ITMDBMovie } from '@/lib/types';
import { NetflixSubNav } from '@/components/common/NetflixSubNav';
import { NetflixRow, RowMediaItem } from '@/components/home/NetflixRow';
import { MovieCard } from './MovieCard';
import { MovieHero } from './MovieHero';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useCatalogRefresh } from '@/hooks/useCatalogRefresh';

export const MOVIE_GENRES = [
  'All',
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Drama',
  'Fantasy',
  'Horror',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Thriller',
];

interface Props {
  heroMovie?: ITMDBMovie;
  initialTrending: ITMDBMovie[];
  initialPopular: ITMDBMovie[];
  initialLatest: ITMDBMovie[];
}

export function MoviesExplorer({ heroMovie, initialTrending, initialPopular, initialLatest }: Props) {
  useCatalogRefresh();
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [sortBy, setSortBy] = useState('rating');
  const [viewMode, setViewMode] = useState<'rows' | 'grid'>('rows');
  const [results, setResults] = useState<ITMDBMovie[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);

  const [actionMovies, setActionMovies] = useState<ITMDBMovie[]>([]);
  const [scifiMovies, setScifiMovies] = useState<ITMDBMovie[]>([]);
  const [comedyMovies, setComedyMovies] = useState<ITMDBMovie[]>([]);
  const [horrorMovies, setHorrorMovies] = useState<ITMDBMovie[]>([]);
  const [dramaMovies, setDramaMovies] = useState<ITMDBMovie[]>([]);
  const [animationMovies, setAnimationMovies] = useState<ITMDBMovie[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const loadShelf = (genre: string, setter: (v: ITMDBMovie[]) => void) => {
      fetch(`/api/movies/search?genre=${encodeURIComponent(genre)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .then((d) => setter(d.results || []))
        .catch(() => {});
    };

    loadShelf('Action', setActionMovies);
    loadShelf('Sci-Fi', setScifiMovies);
    loadShelf('Comedy', setComedyMovies);
    loadShelf('Horror', setHorrorMovies);
    loadShelf('Drama', setDramaMovies);
    loadShelf('Animation', setAnimationMovies);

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

      fetch(`/api/movies/search?${params.toString()}`, { signal })
        .then((r) => {
          if (!r.ok) throw new Error('Failed to load movies');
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

  const toRowItems = (moviesList: ITMDBMovie[]): RowMediaItem[] =>
    moviesList.map((m) => ({
      id: String(m.id),
      type: 'movie',
      title: m.title,
      poster: m.poster_path,
      backdrop: m.backdrop_path,
      rating: m.vote_average,
      year: String(m.release_date || '').substring(0, 4),
    }));

  const top10 = initialPopular.slice(0, 10);
  const isFiltered = selectedGenre !== 'All' || viewMode === 'grid';
  const displayedCount = isFiltered ? results.length : new Set([...initialTrending, ...initialPopular, ...initialLatest].map((m) => m.id)).size;

  return (
    <div>
      <NetflixSubNav
        title="Movies"
        genres={MOVIE_GENRES}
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
              {selectedGenre === 'All' ? 'All Movies' : `${selectedGenre} Movies`}
            </h2>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {results.length} titles found
            </span>
          </div>

          {isLoading ? (
            <LoadingSpinner label="Loading movies..." />
          ) : fetchError ? (
            <EmptyState
              title="Unable to load movies"
              message="There was a problem loading this selection. Try again or clear filters."
              onReset={() => loadFiltered()}
            />
          ) : results.length === 0 ? (
            <EmptyState
              title="No movies found"
              message={`No movies found for ${selectedGenre}. Try selecting another genre.`}
              onReset={() => {
                setSelectedGenre('All');
                setViewMode('rows');
              }}
            />
          ) : (
            <div className="media-poster-grid">
              {results.map((m) => (
                <MovieCard key={m.id} movie={m} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {heroMovie && <MovieHero movie={heroMovie} badgeText="FEATURED MOVIE" />}

          {initialTrending.length > 0 && (
            <NetflixRow
              title="Trending Recent Movies"
              icon={<Flame size={20} color="var(--accent-text)" />}
              items={toRowItems(initialTrending)}
            />
          )}

          {initialLatest.length > 0 && (
            <NetflixRow title="Latest Movies" items={toRowItems(initialLatest)} />
          )}

          {initialPopular.length > 0 && (
            <NetflixRow title="Popular Movies" items={toRowItems(initialPopular)} />
          )}

          {top10.length > 0 && (
            <NetflixRow
              title="Top 10 Popular Movies"
              icon={<Trophy size={20} color="var(--status-rating)" />}
              items={toRowItems(top10)}
              isTop10
            />
          )}

          {actionMovies.length > 0 && (
            <NetflixRow
              title="Action & Adventure Blockbusters"
              icon={<Clapperboard size={20} color="var(--accent-text)" />}
              items={toRowItems(actionMovies)}
            />
          )}

          {scifiMovies.length > 0 && (
            <NetflixRow
              title="Sci-Fi & Fantasy Epics"
              icon={<Compass size={20} color="var(--accent-text)" />}
              items={toRowItems(scifiMovies)}
            />
          )}

          {dramaMovies.length > 0 && (
            <NetflixRow
              title="Critically Acclaimed Dramas"
              icon={<Film size={20} color="var(--accent-text)" />}
              items={toRowItems(dramaMovies)}
            />
          )}

          {comedyMovies.length > 0 && (
            <NetflixRow
              title="Laugh-Out-Loud Comedies"
              icon={<Film size={20} color="var(--accent-text)" />}
              items={toRowItems(comedyMovies)}
            />
          )}

          {horrorMovies.length > 0 && (
            <NetflixRow
              title="Chilling Horror & Thrillers"
              icon={<Film size={20} color="var(--accent-text)" />}
              items={toRowItems(horrorMovies)}
            />
          )}

          {animationMovies.length > 0 && (
            <NetflixRow
              title="Animation & Family Hits"
              icon={<Film size={20} color="var(--accent-text)" />}
              items={toRowItems(animationMovies)}
            />
          )}
        </>
      )}
    </div>
  );
}

export default MoviesExplorer;
