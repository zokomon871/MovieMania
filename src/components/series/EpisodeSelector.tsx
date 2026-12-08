'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Play, Search, LayoutGrid, List } from 'lucide-react';
import { IEpisode } from '@/lib/types';
import { getImageUrl } from '@/lib/mediaUtils';
import { SafeMediaImage } from '@/components/common/SafeMediaImage';
import { useRovingKeyboard } from '@/hooks/useRovingKeyboard';

interface Props {
  episodes: IEpisode[];
  currentSeason: number;
  currentEpisode: number;
  onSelectEpisode: (season: number, episode: number) => void;
  onSelectSeason: (season: number) => void;
}

export function EpisodeSelector({
  episodes,
  currentSeason,
  currentEpisode,
  onSelectEpisode,
  onSelectSeason,
}: Props) {
  const [epSearch, setEpSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const seasonTabsRef = useRef<HTMLDivElement>(null);

  const { handleKeyDown: handleSeasonTabKeys } = useRovingKeyboard<HTMLDivElement>(
    seasonTabsRef,
    '[role="tab"]'
  );

  const seasons = useMemo(
    () => Array.from(new Set(episodes.map((e) => e.season))).sort((a, b) => a - b),
    [episodes]
  );

  const activeEpisodes = useMemo(() => {
    const q = epSearch.trim().toLowerCase();
    return episodes
      .filter((e) => e.season === currentSeason)
      .filter(
        (e) =>
          !q ||
          (e.title || '').toLowerCase().includes(q) ||
          String(e.episode).includes(q) ||
          (e.overview || '').toLowerCase().includes(q)
      )
      .sort((a, b) => a.episode - b.episode);
  }, [episodes, currentSeason, epSearch]);

  return (
    <section className="episodes-panel" id="episodes" aria-label="Episodes">
      <div className="episodes-header">
        <h2 className="episodes-title">Episodes</h2>

        <div className="episodes-controls">
          <div className="episodes-search-wrap">
            <Search size={14} className="episodes-search-icon" aria-hidden="true" />
            <input
              type="text"
              value={epSearch}
              onChange={(e) => setEpSearch(e.target.value)}
              placeholder="Find episode..."
              aria-label="Filter episodes in current season"
              className="episodes-search-input"
            />
          </div>

          {seasons.length > 6 && (
            <select
              className="episodes-select"
              aria-label="Quick jump season"
              value={currentSeason}
              onChange={(e) => onSelectSeason(parseInt(e.target.value, 10))}
            >
              {seasons.map((s) => {
                const count = episodes.filter((e) => e.season === s).length;
                return (
                  <option key={s} value={s}>
                    Season {s} ({count} eps)
                  </option>
                );
              })}
            </select>
          )}

          <div className="explorer-view-switch" role="group" aria-label="Episode layout">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`explorer-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
              aria-pressed={viewMode === 'grid'}
              aria-label="Grid view"
            >
              <LayoutGrid size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`explorer-view-btn ${viewMode === 'list' ? 'active' : ''}`}
              aria-pressed={viewMode === 'list'}
              aria-label="List view"
            >
              <List size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Consistent season pills across all shows (quick select still available above for long 7+ season series) */}
      {seasons.length > 0 && (
        <div
          ref={seasonTabsRef}
          className="season-pills-scroll"
          role="tablist"
          aria-label="Seasons"
          onKeyDown={handleSeasonTabKeys}
        >
          {seasons.map((s) => {
            const count = episodes.filter((e) => e.season === s).length;
            const isSelected = s === currentSeason;
            return (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectSeason(s)}
                className={`season-pill-btn ${isSelected ? 'active' : ''}`}
              >
                Season {s} ({count})
              </button>
            );
          })}
        </div>
      )}

      {activeEpisodes.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', padding: '24px 0', textAlign: 'center' }}>
          No episodes matched &ldquo;{epSearch}&rdquo; in Season {currentSeason}.
        </p>
      ) : (
        <div className={`episodes-grid ${viewMode === 'list' ? 'list-layout' : ''}`}>
          {activeEpisodes.map((ep) => {
            const isCurrent = ep.season === currentSeason && ep.episode === currentEpisode;
            const thumbnail = getImageUrl(ep.thumbnail || null);
            const epTitle = ep.title || `Episode ${ep.episode}`;

            return (
              <button
                key={ep.id || `${ep.season}:${ep.episode}`}
                type="button"
                onClick={() => onSelectEpisode(ep.season, ep.episode)}
                className={`ep-card ${isCurrent ? 'is-playing' : ''}`}
                aria-current={isCurrent ? 'true' : undefined}
                aria-label={`Season ${ep.season} Episode ${ep.episode}: ${epTitle}${
                  isCurrent ? ' (Currently playing)' : ''
                }`}
              >
                <div className="ep-thumb-box">
                  <SafeMediaImage
                    src={thumbnail}
                    alt=""
                    fill
                    sizes="(max-width: 560px) 122px, 260px"
                  />

                  <span className="ep-badge-num" aria-hidden="true">
                    {isCurrent ? 'PLAYING' : `E${ep.episode}`}
                  </span>

                  <div className="ep-play-overlay" aria-hidden="true">
                    <div className="ep-play-circle">
                      <Play size={18} fill="currentColor" style={{ marginLeft: '2px' }} />
                    </div>
                  </div>
                </div>

                <div className="ep-body">
                  <div className="ep-name" title={epTitle}>
                    {ep.episode}. {epTitle}
                  </div>
                  <p className="ep-desc">
                    {ep.overview || 'Stream episode in HD.'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default EpisodeSelector;
