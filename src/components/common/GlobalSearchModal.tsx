'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback, useId } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, Loader2, Tv, Clock, Sparkles } from 'lucide-react';
import { ITMDBMovie, ISeries, IChannel } from '@/lib/types';
import { getImageUrl, formatYear, FALLBACK_POSTER } from '@/lib/mediaUtils';
import { useDebounce } from '@/hooks/useDebounce';
import { AccessibleModal } from '@/components/common/AccessibleModal';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onPlayChannel?: (channel: IChannel) => void;
}

type SearchFilterType = 'all' | 'movie' | 'series' | 'channel';

const STORAGE_KEY = 'moviemania_recent_searches';

const SURPRISE_PICKS = [
  'Dune: Part Two',
  'Interstellar',
  'Inception',
  'Stranger Things',
  'Arcane',
  'Breaking Bad',
  'The Dark Knight',
  'Attack on Titan',
  'Cyberpunk: Edgerunners',
  'Spider-Man: Across the Spider-Verse',
];

const DEFAULT_RECOMMENDATIONS = [
  { id: 'tt15239678', title: 'Dune: Part Two', type: 'movie' as const, year: '2024', poster: 'https://image.tmdb.org/t/p/w200/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg' },
  { id: 'tt0903747', title: 'Breaking Bad', type: 'series' as const, year: '2008', poster: 'https://images.metahub.space/poster/medium/tt0903747/img' },
  { id: 'tt4574334', title: 'Stranger Things', type: 'series' as const, year: '2016', poster: 'https://images.metahub.space/poster/medium/tt4574334/img' },
  { id: 'tt0816692', title: 'Interstellar', type: 'movie' as const, year: '2014', poster: 'https://image.tmdb.org/t/p/w200/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg' },
  { id: 'tt1375666', title: 'Inception', type: 'movie' as const, year: '2010', poster: 'https://image.tmdb.org/t/p/w200/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg' },
  { id: 'tt5232792', title: 'Lost in Space', type: 'series' as const, year: '2018', poster: 'https://images.metahub.space/poster/medium/tt5232792/img' },
];

export function GlobalSearchModal({ isOpen, onClose, onPlayChannel }: Props) {
  const router = useRouter();
  const dialogLabelId = useId();
  const listboxId = useId();

  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<SearchFilterType>('all');
  const [movies, setMovies] = useState<ITMDBMovie[]>([]);
  const [series, setSeries] = useState<ISeries[]>([]);
  const [channels, setChannels] = useState<IChannel[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  const searchCacheRef = useRef<Map<string, { movies: ITMDBMovie[]; series: ISeries[]; channels: IChannel[] }>>(
    new Map()
  );
  const abortControllerRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const debouncedQuery = useDebounce(query, 180);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setRecentSearches(parsed.slice(0, 6));
      }
    } catch {
      // ignore
    }
  }, []);

  const saveRecentSearch = useCallback((term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 6);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const removeRecentSearch = useCallback((term: string) => {
    setRecentSearches((prev) => {
      const updated = prev.filter((item) => item.toLowerCase() !== term.toLowerCase());
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSelectedIndex(-1);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q) {
      setMovies([]);
      setSeries([]);
      setChannels([]);
      setIsLoading(false);
      setSelectedIndex(-1);
      return;
    }

    const cacheKey = q.toLowerCase();
    if (searchCacheRef.current.has(cacheKey)) {
      const cached = searchCacheRef.current.get(cacheKey)!;
      setMovies(cached.movies);
      setSeries(cached.series);
      setChannels(cached.channels);
      setIsLoading(false);
      setSelectedIndex(-1);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setSelectedIndex(-1);

    const fetchAll = async () => {
      try {
        const [movRes, serRes, chanRes] = await Promise.all([
          fetch(`/api/movies/search?query=${encodeURIComponent(q)}`, { signal: controller.signal })
            .then((r) => (r.ok ? r.json() : { results: [] }))
            .catch(() => ({ results: [] })),
          fetch(`/api/series/search?query=${encodeURIComponent(q)}`, { signal: controller.signal })
            .then((r) => (r.ok ? r.json() : { results: [] }))
            .catch(() => ({ results: [] })),
          fetch(`/api/channels?search=${encodeURIComponent(q)}&limit=10`, { signal: controller.signal })
            .then((r) => (r.ok ? r.json() : { channels: [] }))
            .catch(() => ({ channels: [] })),
        ]);

        if (controller.signal.aborted) return;

        const movs = movRes.results || [];
        const sers = serRes.results || [];
        const chans = chanRes.channels || [];

        if (searchCacheRef.current.size > 40) {
          const oldest = searchCacheRef.current.keys().next().value;
          if (oldest) searchCacheRef.current.delete(oldest);
        }
        searchCacheRef.current.set(cacheKey, { movies: movs, series: sers, channels: chans });

        setMovies(movs);
        setSeries(sers);
        setChannels(chans);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    fetchAll();
    return () => controller.abort();
  }, [debouncedQuery]);

  type FlatResult =
    | { type: 'movie'; id: string; title: string; year?: string; poster: string | null; href: string }
    | { type: 'series'; id: string; title: string; year?: string; poster: string | null; href: string }
    | { type: 'channel'; id: string; title: string; logo?: string; channel: IChannel };

  const flatResults: FlatResult[] = useMemo(() => {
    const list: FlatResult[] = [];
    if (filterType === 'all' || filterType === 'movie') {
      movies.forEach((m) =>
        list.push({
          type: 'movie',
          id: String(m.id),
          title: m.title,
          year: formatYear(m.release_date),
          poster: m.poster_path || m.backdrop_path,
          href: `/movies/${m.id}`,
        })
      );
    }
    if (filterType === 'all' || filterType === 'series') {
      series.forEach((s) =>
        list.push({
          type: 'series',
          id: String(s.id),
          title: s.title,
          year: s.year || 'TV',
          poster: s.poster || s.backdrop || null,
          href: `/series/${s.id}`,
        })
      );
    }
    if (filterType === 'all' || filterType === 'channel') {
      channels.forEach((c) =>
        list.push({
          type: 'channel',
          id: String(c.id),
          title: c.name,
          logo: c.logo,
          channel: c,
        })
      );
    }
    return list;
  }, [movies, series, channels, filterType]);

  useEffect(() => {
    if (selectedIndex >= 0) {
      itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const handleSelectChannel = useCallback(
    (channel: IChannel) => {
      saveRecentSearch(channel.name);
      onClose();
      if (onPlayChannel) {
        onPlayChannel(channel);
      } else {
        router.push('/#live-directory');
      }
    },
    [onClose, onPlayChannel, router, saveRecentSearch]
  );

  const activateResult = useCallback(
    (target: FlatResult) => {
      if (target.type === 'channel') {
        handleSelectChannel(target.channel);
      } else {
        saveRecentSearch(target.title);
        onClose();
        router.push(target.href);
      }
    },
    [handleSelectChannel, onClose, router, saveRecentSearch]
  );

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && flatResults.length > 0) {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === 'ArrowUp' && flatResults.length > 0) {
      e.preventDefault();
      setSelectedIndex((prev) => (prev <= 0 ? flatResults.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      if (selectedIndex >= 0 && selectedIndex < flatResults.length) {
        e.preventDefault();
        activateResult(flatResults[selectedIndex]);
      } else if (query.trim()) {
        saveRecentSearch(query.trim());
      }
    }
  };

  const handleSurpriseMe = () => {
    const randomPick = SURPRISE_PICKS[Math.floor(Math.random() * SURPRISE_PICKS.length)];
    setFilterType('all');
    setQuery(randomPick);
    inputRef.current?.focus();
  };

  const counts = {
    all: movies.length + series.length + channels.length,
    movie: movies.length,
    series: series.length,
    channel: channels.length,
  };

  const showLiveResults = Boolean(query.trim() && !isLoading && flatResults.length > 0);

  return (
    <AccessibleModal isOpen={isOpen} onClose={onClose} ariaLabelledBy={dialogLabelId} alignTop>
      <div className="search-modal-window">
        <h2 id={dialogLabelId} className="sr-only">
          Search movies, TV shows, and live channels
        </h2>

        {/* Single Clear Pill + Single Close Button (No confusing dual X icons) */}
        <div className="search-bar-row">
          {isLoading ? (
            <Loader2
              size={20}
              color="var(--accent-text)"
              style={{ animation: 'spin 0.8s linear infinite', flexShrink: 0 }}
              aria-hidden="true"
            />
          ) : (
            <Search size={20} color="var(--text-muted)" style={{ flexShrink: 0 }} aria-hidden="true" />
          )}

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search movies, series, or live TV..."
            aria-label="Search movies, series, or live TV"
            className="search-input-field"
            role="combobox"
            aria-expanded={showLiveResults}
            aria-controls={listboxId}
            aria-activedescendant={showLiveResults && selectedIndex >= 0 ? `search-opt-${selectedIndex}` : undefined}
            aria-autocomplete="list"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="search-clear-pill"
              aria-label="Clear search query"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="modal-close-btn"
            aria-label="Close search dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="search-filter-tabs" role="tablist" aria-label="Filter search results">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'movie', label: 'Movies' },
              { key: 'series', label: 'TV Shows' },
              { key: 'channel', label: 'Live TV' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filterType === tab.key}
              onClick={() => {
                setFilterType(tab.key);
                setSelectedIndex(-1);
              }}
              className={`search-filter-tab ${filterType === tab.key ? 'active' : ''}`}
            >
              {tab.label}
              {query.trim() ? ` (${counts[tab.key]})` : ''}
            </button>
          ))}
        </div>

        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {query.trim()
            ? isLoading
              ? 'Searching catalog'
              : `${flatResults.length} results available`
            : ''}
        </div>

        <div className="search-surprise-card">
          <span className="search-surprise-text">Not sure what to watch?</span>
          <button type="button" onClick={handleSurpriseMe} className="search-surprise-btn">
            <Sparkles size={15} aria-hidden="true" />
            <span>Surprise me</span>
          </button>
        </div>

        {/* Strict WAI-ARIA Listbox when active query results exist; standard region when browsing defaults */}
        {showLiveResults ? (
          <div className="search-results-list" id={listboxId} role="listbox" aria-label="Search results">
            {flatResults.map((item, idx) => {
              const isFocused = selectedIndex === idx;

              if (item.type === 'channel') {
                return (
                  <div
                    key={`c-${item.id}`}
                    id={`search-opt-${idx}`}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    role="option"
                    tabIndex={-1}
                    aria-selected={isFocused}
                    onClick={() => activateResult(item)}
                    className={`search-item-row ${isFocused ? 'keyboard-focused' : ''}`}
                  >
                    <div className="search-item-thumb is-channel">
                      {item.logo ? (
                        <img src={item.logo} alt="" />
                      ) : (
                        <Tv size={18} aria-hidden="true" />
                      )}
                    </div>
                    <div className="search-item-info">
                      <div className="search-item-title">{item.title}</div>
                      <div className="search-item-meta">
                        <span className="search-item-badge live">LIVE</span>
                        <span>{item.channel.country || 'Global'}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              const posterUrl = getImageUrl(item.poster);
              return (
                <div
                  key={`${item.type}-${item.id}`}
                  id={`search-opt-${idx}`}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  role="option"
                  tabIndex={-1}
                  aria-selected={isFocused}
                  onClick={() => activateResult(item)}
                  className={`search-item-row ${isFocused ? 'keyboard-focused' : ''}`}
                >
                  <div className="search-item-thumb">
                    <img
                      src={posterUrl}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        if (e.currentTarget.src !== FALLBACK_POSTER) {
                          e.currentTarget.src = FALLBACK_POSTER;
                        }
                      }}
                    />
                  </div>
                  <div className="search-item-info">
                    <div className="search-item-title">{item.title}</div>
                    <div className="search-item-meta">
                      <span className="search-item-badge">
                        {item.type === 'movie' ? 'Movie' : 'Series'}
                      </span>
                      {item.year && <span>{item.year}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="search-results-list" id={listboxId}>
            {isLoading && (
              <div>
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="search-skeleton-row">
                    <div className="search-skeleton-thumb skeleton" />
                    <div className="search-skeleton-text skeleton" />
                  </div>
                ))}
              </div>
            )}

            {!isLoading && query.trim() && flatResults.length === 0 && (
              <div className="search-empty-message">
                No titles or channels matched &ldquo;{query}&rdquo;
              </div>
            )}

            {!isLoading && !query.trim() && (
              <>
                {recentSearches.length > 0 && (
                  <div style={{ marginBottom: '8px' }}>
                    <div className="search-section-head">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={13} aria-hidden="true" />
                        Recent Searches
                      </span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="search-clear-recent-btn"
                      >
                        Clear all
                      </button>
                    </div>
                    {recentSearches.map((term) => (
                      <div key={term} className="search-item-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setQuery(term);
                            saveRecentSearch(term);
                            inputRef.current?.focus();
                          }}
                          className="search-item-row"
                          style={{ paddingRight: '52px' }}
                        >
                          <Clock size={16} color="var(--text-muted)" aria-hidden="true" />
                          <span className="search-item-title">{term}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRecentSearch(term)}
                          className="search-remove-recent"
                          aria-label={`Remove "${term}" from recent searches`}
                        >
                          <X size={15} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <div className="search-section-head">
                    <span>Popular Titles</span>
                  </div>
                  {DEFAULT_RECOMMENDATIONS.map((item) => (
                    <Link
                      key={item.id}
                      href={item.type === 'movie' ? `/movies/${item.id}` : `/series/${item.id}`}
                      onClick={() => {
                        saveRecentSearch(item.title);
                        onClose();
                      }}
                      className="search-item-row"
                    >
                      <div className="search-item-thumb">
                        <img src={item.poster} alt="" loading="lazy" />
                      </div>
                      <div className="search-item-info">
                        <div className="search-item-title">{item.title}</div>
                        <div className="search-item-meta">
                          <span className="search-item-badge">
                            {item.type === 'movie' ? 'Movie' : 'Series'}
                          </span>
                          <span>{item.year}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <div className="search-footer-hints" aria-hidden="true">
          <span>↑↓ Navigate · ↵ Open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </AccessibleModal>
  );
}

export default GlobalSearchModal;
