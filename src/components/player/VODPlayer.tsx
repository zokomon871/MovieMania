'use client';

import React, { useRef } from 'react';
import { VODServer } from '@/lib/mediaUtils';
import { useAutoStreamServer } from '@/hooks/useAutoStreamServer';
import { ServerSwitcher } from './ServerSwitcher';
import { SkipControls } from './SkipControls';

interface VODPlayerProps {
  tmdbId?: string | number;
  imdbId?: string | number;
  title: string;
  onProgress?: (percent: number) => void;
}

export function VODPlayer({ tmdbId, imdbId, title, onProgress }: VODPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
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
          ref={iframeRef}
          key={activeUrl}
          src={activeUrl}
          title={`Playing ${title}`}
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          onLoad={markServerLoaded}
          onError={markServerError}
        />
        <SkipControls
          type="movie"
          imdbId={String(imdbId || '')}
          activeServer={activeServer}
          iframeRef={iframeRef}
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
