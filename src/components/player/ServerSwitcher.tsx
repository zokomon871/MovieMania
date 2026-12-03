'use client';

import React from 'react';
import { RefreshCw, ShieldCheck, Zap } from 'lucide-react';
import { VODServer } from '@/lib/mediaUtils';
import { ServerMode } from '@/hooks/useAutoStreamServer';

export const VOD_SERVERS: Array<{ key: VODServer; name: string; badge: string; num: string }> = [
  { key: 'modiplay', name: 'CineVerse', badge: '1080p', num: '#1' },
  { key: 'iqsmart', name: 'AutoEmbed', badge: '1080p', num: '#2' },
  { key: 'vidsrc', name: 'VidSrc', badge: 'HD', num: '#3' },
  { key: 'vidlink', name: 'VidLink', badge: '1080p', num: '#4' },
  { key: 'cinesrc', name: 'CineSrc', badge: 'HD', num: '#5' },
];

interface ServerSwitcherProps {
  selectedMode: ServerMode;
  activeServer: VODServer;
  switchMessage: string | null;
  onSelectMode: (mode: ServerMode) => void;
  onNextServer: () => void;
}

export function ServerSwitcher({
  selectedMode,
  activeServer,
  switchMessage,
  onSelectMode,
  onNextServer,
}: ServerSwitcherProps) {
  return (
    <div className="server-switcher-box">
      <div className="server-strip-heading">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span>Stream Server</span>
          <span className="server-auto-badge">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Auto-healing active</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onNextServer}
          className="server-next-btn"
          title="Switch to next stream mirror"
        >
          <RefreshCw size={13} aria-hidden="true" />
          <span>Try Next Server</span>
        </button>
      </div>

      {switchMessage && (
        <div className="server-toast-banner" role="status" aria-live="polite">
          {switchMessage}
        </div>
      )}

      <div className="server-grid" id="playerServerGrid" role="group" aria-label="Stream server mirrors">
        <button
          type="button"
          onClick={() => onSelectMode('auto')}
          className={`server-chip ${selectedMode === 'auto' ? 'active' : ''}`}
          aria-pressed={selectedMode === 'auto'}
        >
          <span className="server-dot" aria-hidden="true" />
          <Zap size={13} aria-hidden="true" />
          <span>Auto (Best)</span>
          <span className="server-badge">SMART</span>
        </button>

        {VOD_SERVERS.map((srv) => {
          const isCurrent =
            selectedMode === srv.key || (selectedMode === 'auto' && activeServer === srv.key);
          return (
            <button
              key={srv.key}
              type="button"
              onClick={() => onSelectMode(srv.key)}
              className={`server-chip ${isCurrent ? 'active' : ''}`}
              aria-pressed={isCurrent}
            >
              <span className="server-dot" aria-hidden="true" />
              <span className="server-num">{srv.num}</span>
              <span>{srv.name}</span>
              <span className="server-badge">{srv.badge}</span>
            </button>
          );
        })}
      </div>
      <p className="server-skip-hint">For Skip Intro and Skip Credits, choose CineSrc. Buttons appear when timing data is available.</p>
    </div>
  );
}
