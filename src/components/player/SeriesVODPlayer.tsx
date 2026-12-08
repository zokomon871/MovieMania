'use client';

import React, { useRef, useState } from 'react';
import { SkipForward, SkipBack } from 'lucide-react';
import { VODServer } from '@/lib/mediaUtils';
import { useAutoStreamServer } from '@/hooks/useAutoStreamServer';
import { ServerSwitcher } from './ServerSwitcher';
import { SkipControls } from './SkipControls';

interface Props {
  seriesId: string;
  tmdbId?: string | number;
  title: string;
  season: number;
  episode: number;
  hasPrevEpisode?: boolean;
  onPrevEpisode?: () => void;
  hasNextEpisode?: boolean;
  onNextEpisode?: () => void;
  onProgress?: (percent: number) => void;
}

export function SeriesVODPlayer({
  seriesId,
  tmdbId,
  title,
  season,
  episode,
  hasPrevEpisode = false,
  onPrevEpisode,
  hasNextEpisode = false,
  onNextEpisode,
  onProgress,
}: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [hasSkipData, setHasSkipData] = useState(false);

  const {
    selectedMode,
    activeServer,
    activeUrl,
    isSwitching,
    switchMessage,
    handleSelectMode,
    handleNextServer,
    markServerLoaded,
    markServerError,
  } = useAutoStreamServer({
    type: 'series',
    id: seriesId,
    tmdbId,
    season,
    episode,
    onProgress,
  });

  return (
    <div style={{ width: '100%' }}>
      <div className="player-stage">
        {isSwitching && (
          <div className="vod-loading-overlay" role="status" aria-live="polite">
            <div className="vod-spinner" aria-hidden="true" />
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Connecting to episode stream mirror...
            </span>
          </div>
        )}

        <iframe
          ref={iframeRef}
          key={activeUrl}
          src={activeUrl}
          title={`Playing ${title} Season ${season} Episode ${episode}`}
          referrerPolicy={activeServer === 'hdplay4u' ? 'origin' : 'no-referrer'}
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          onLoad={markServerLoaded}
          onError={markServerError}
        />
        <SkipControls
          type="series"
          imdbId={seriesId}
          season={season}
          episode={episode}
          activeServer={activeServer}
          iframeRef={iframeRef}
          hasNextEpisode={hasNextEpisode}
          onNextEpisode={onNextEpisode}
          onAvailabilityChange={setHasSkipData}
        />
      </div>

      <ServerSwitcher
        selectedMode={selectedMode}
        activeServer={activeServer as VODServer}
        switchMessage={switchMessage}
        hasSkipData={hasSkipData}
        onSelectMode={handleSelectMode}
        onNextServer={handleNextServer}
      />

      <div className="ep-navigator-bar">
        <button
          type="button"
          onClick={onPrevEpisode}
          disabled={!hasPrevEpisode || !onPrevEpisode}
          className="ep-nav-btn"
        >
          <SkipBack size={15} aria-hidden="true" />
          <span>Previous Episode</span>
        </button>

        <span className="ep-nav-status">
          Season {season} • Episode {episode}
        </span>

        <button
          type="button"
          onClick={onNextEpisode}
          disabled={!hasNextEpisode || !onNextEpisode}
          className="ep-nav-btn"
        >
          <span>Next Episode</span>
          <SkipForward size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default SeriesVODPlayer;
