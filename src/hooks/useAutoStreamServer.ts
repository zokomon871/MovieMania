'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { VODServer, getMovieStreamUrls, getSeriesStreamUrls } from '@/lib/mediaUtils';

export type ServerMode = 'auto' | VODServer;

const SERVER_ORDER: VODServer[] = [
  'modiplay',
  'iqsmart',
  'vidsrc',
  'vidlink',
  'cinesrc',
  'hdplay4u',
  'vidout',
];

interface UseAutoStreamServerProps {
  type: 'movie' | 'series';
  id: string | number;
  tmdbId?: string | number;
  season?: number;
  episode?: number;
  onProgress?: (percent: number) => void;
}

export function useAutoStreamServer({
  type,
  id,
  tmdbId,
  season = 1,
  episode = 1,
  onProgress,
}: UseAutoStreamServerProps) {
  const [selectedMode, setSelectedMode] = useState<ServerMode>('auto');
  const [activeServer, setActiveServer] = useState<VODServer>('modiplay');
  const [resolvedUrls, setResolvedUrls] = useState<Record<VODServer, string> | null>(null);
  const [failedServers, setFailedServers] = useState<Set<VODServer>>(new Set());
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchMessage, setSwitchMessage] = useState<string | null>(null);
  const [isVerifiedPlaying, setIsVerifiedPlaying] = useState(false);
  const failoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  const fallbackUrls: Record<VODServer, string> =
    type === 'series'
      ? getSeriesStreamUrls(String(id), season, episode, tmdbId)
      : getMovieStreamUrls(id, tmdbId);
  const streamUrls = resolvedUrls ?? fallbackUrls;

  useEffect(() => {
    try {
      const saved = localStorage.getItem('moviemania_vod_server');
      if (
        saved === 'auto' ||
        saved === 'vidsrc' ||
        saved === 'vidlink' ||
        saved === 'cinesrc' ||
        saved === 'modiplay' ||
        saved === 'iqsmart' ||
        saved === 'hdplay4u' ||
        saved === 'vidout'
      ) {
        setSelectedMode(saved as ServerMode);
        if (saved !== 'auto') {
          setActiveServer(saved as VODServer);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Resolve authoritative URLs & fastest server probe cleanly via server endpoint
  useEffect(() => {
    if (!id) return;
    let isCancelled = false;

    setFailedServers(new Set());
    setIsVerifiedPlaying(false);
    setResolvedUrls(null);

    const controller = new AbortController();
    const queryParams = new URLSearchParams({
      id: String(id),
      type,
      ...(tmdbId ? { tmdbId: String(tmdbId) } : {}),
      ...(type === 'series' ? { season: String(season), episode: String(episode) } : {}),
    });

    fetch(`/api/stream/check?${queryParams.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isCancelled || !data) return;
        if (data.urls) {
          setResolvedUrls(data.urls as Record<VODServer, string>);
        }
        if (selectedMode === 'auto' && data.bestServer && data.bestServer !== activeServer) {
          setSwitchMessage(`Auto-selected fastest server: ${String(data.bestServer).toUpperCase()}`);
          setActiveServer(data.bestServer);
          setTimeout(() => setSwitchMessage(null), 3200);
        }
      })
      .catch(() => {
        // fallback gracefully to public client embed URLs
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, type, season, episode, tmdbId, selectedMode]);

  const failoverToNext = useCallback(
    (reason?: string) => {
      setFailedServers((prev) => {
        const nextSet = new Set(prev);
        nextSet.add(activeServer);

        const candidate = SERVER_ORDER.find((s) => !nextSet.has(s));
        if (candidate) {
          setIsSwitching(true);
          setSwitchMessage(reason || `Auto-switching to ${candidate.toUpperCase()}...`);
          setActiveServer(candidate);
          setTimeout(() => {
            setIsSwitching(false);
            setTimeout(() => setSwitchMessage(null), 3000);
          }, 700);
        } else {
          nextSet.clear();
          const currentIndex = SERVER_ORDER.indexOf(activeServer);
          const next = SERVER_ORDER[(currentIndex + 1) % SERVER_ORDER.length];
          setActiveServer(next);
          setSwitchMessage('Retrying available stream mirrors...');
          setTimeout(() => setSwitchMessage(null), 3000);
        }

        return nextSet;
      });
    },
    [activeServer]
  );

  useEffect(() => {
    if (selectedMode !== 'auto' || isVerifiedPlaying) return;

    if (failoverTimeoutRef.current) clearTimeout(failoverTimeoutRef.current);

    failoverTimeoutRef.current = setTimeout(() => {
      if (!isVerifiedPlaying) {
        failoverToNext(`${activeServer.toUpperCase()} timed out. Trying next mirror...`);
      }
    }, 9000);

    return () => {
      if (failoverTimeoutRef.current) clearTimeout(failoverTimeoutRef.current);
    };
  }, [activeServer, selectedMode, isVerifiedPlaying, failoverToNext]);

  // Listen to player postMessage events for ready & real playback progress
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!data || typeof data !== 'object') return;

        if (
          data.type === 'PLAYER_EVENT' ||
          data.event === 'ready' ||
          data.event === 'play' ||
          data.type === 'vidlink_timeupdate'
        ) {
          setIsVerifiedPlaying(true);
          if (failoverTimeoutRef.current) clearTimeout(failoverTimeoutRef.current);
        }

        const currentTime = Number(data.currentTime ?? data.data?.currentTime ?? data.time);
        const duration = Number(data.duration ?? data.data?.duration);
        if (Number.isFinite(currentTime) && Number.isFinite(duration) && duration > 0) {
          const pct = Math.min(98, Math.max(5, Math.round((currentTime / duration) * 100)));
          onProgressRef.current?.(pct);
        }
      } catch {
        // ignore non-JSON messages
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleSelectMode = (mode: ServerMode) => {
    setSelectedMode(mode);
    try {
      localStorage.setItem('moviemania_vod_server', mode);
    } catch {
      // ignore
    }

    if (mode === 'auto') {
      setFailedServers(new Set());
      setSwitchMessage('Switched to Auto Detection');
      setTimeout(() => setSwitchMessage(null), 2500);
    } else {
      setActiveServer(mode);
      setIsVerifiedPlaying(false);
      setSwitchMessage(`Switched to ${mode.toUpperCase()}`);
      setTimeout(() => setSwitchMessage(null), 2500);
    }
  };

  const handleNextServer = () => {
    const currentIndex = SERVER_ORDER.indexOf(activeServer);
    const nextServer = SERVER_ORDER[(currentIndex + 1) % SERVER_ORDER.length];
    setActiveServer(nextServer);
    setSwitchMessage(`Switched to ${nextServer.toUpperCase()}`);
    setTimeout(() => setSwitchMessage(null), 2500);
  };

  const markServerLoaded = () => {
    setIsVerifiedPlaying(true);
    if (failoverTimeoutRef.current) clearTimeout(failoverTimeoutRef.current);
  };

  const markServerError = () => {
    failoverToNext(`${activeServer.toUpperCase()} failed to load. Auto-switching...`);
  };

  return {
    selectedMode,
    activeServer,
    activeUrl: streamUrls[activeServer],
    streamUrls,
    failedServers,
    isSwitching,
    switchMessage,
    isVerifiedPlaying,
    handleSelectMode,
    handleNextServer,
    markServerLoaded,
    markServerError,
  };
}
