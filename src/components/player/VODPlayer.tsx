'use client';

import React from 'react';
import { VODServer } from '@/lib/mediaUtils';
import { useAutoStreamServer } from '@/hooks/useAutoStreamServer';
import { ServerSwitcher } from './ServerSwitcher';

interface VODPlayerProps {
  tmdbId?: string | number;
  imdbId?: string | number;
  title: string;
  onProgress?: (percent: number) => void;
}

export function VODPlayer({ tmdbId, imdbId, title, onProgress }: VODPlayerProps) {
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
    type: 'movie',
    id: imdbId || tmdbId || '',
    tmdbId,
    onProgress,
  });

  return (
    <div style={{ width: '100%' }}>
      <div className="player-stage">
        {isSwitching && (
          <div className="vod-loading-overlay" role="status" aria-live="polite">
            <div className="vod-spinner" aria-hidden="true" />
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Connecting to stream mirror...
            </span>
          </div>
        )}

        <iframe
          key={activeUrl}
          src={activeUrl}
          title={`Playing ${title}`}
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          onLoad={markServerLoaded}
          onError={markServerError}
        />
      </div>

      <ServerSwitcher
        selectedMode={selectedMode}
        activeServer={activeServer as VODServer}
        switchMessage={switchMessage}
        onSelectMode={handleSelectMode}
        onNextServer={handleNextServer}
      />
    </div>
  );
}

export default VODPlayer;
