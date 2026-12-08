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
  { key: 'cinesrc', name: 'CineSrc', badge: 'Skip', num: '#5' },
  { key: 'hdplay4u', name: 'HDPlay4u', badge: 'Multi', num: '#6' },
  { key: 'vidout', name: 'VidOut', badge: 'Multi', num: '#7' },
];

interface ServerSwitcherProps {
  selectedMode: ServerMode;
  activeServer: VODServer;
  switchMessage: string | null;
  hasSkipData?: boolean;
  onSelectMode: (mode: ServerMode) => void;
  onNextServer: () => void;
}

export function ServerSwitcher({
  selectedMode,
  activeServer,
  switchMessage,
  hasSkipData = false,
  onSelectMode,
  onNextServer,
}: ServerSwitcherProps) {
  const activeServerName = VOD_SERVERS.find((s) => s.key === activeServer)?.name || activeServer;

  return (
    <div className="server-switcher-box">
      <div className="server-strip-heading">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span>Stream Server</span>
          <span className="server-auto-badge">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>
              {selectedMode === 'auto' ? `Auto via ${activeServerName}` : `Pinned: ${activeServerName}`}
            </span>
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
          const isExplicitSelection = selectedMode === srv.key;
          const isAutoRouted = selectedMode === 'auto' && activeServer === srv.key;
          return (
            <button
              key={srv.key}
              type="button"
              onClick={() => onSelectMode(srv.key)}
              className={`server-chip ${isExplicitSelection ? 'active' : ''} ${
                isAutoRouted ? 'is-routed' : ''
              }`}
              aria-pressed={isExplicitSelection}
              aria-label={`${srv.name} (${srv.badge})${isAutoRouted ? ' — currently auto-selected' : ''}`}
            >
              <span className="server-dot" aria-hidden="true" />
              <span className="server-num">{srv.num}</span>
              <span>{srv.name}</span>
              <span className="server-badge">{srv.badge}</span>
            </button>
          );
        })}
      </div>

      <p className="server-skip-hint">
        For automatic <strong>Skip Intro</strong> &amp; <strong>Skip Credits</strong>, choose{' '}
        <strong>CineSrc (#5)</strong>.
        {hasSkipData && (
          <span className="vod-skip-toolbar-credit" style={{ marginLeft: '8px' }}>
            Timings by{' '}
            <a href="https://introdb.app" target="_blank" rel="noreferrer">
              IntroDB
            </a>
          </span>
        )}
      </p>
    </div>
  );
}
