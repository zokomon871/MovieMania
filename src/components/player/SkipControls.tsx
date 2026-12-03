'use client';

import { RefObject, useEffect, useState } from 'react';
import { SkipForward } from 'lucide-react';
import { EMPTY_SKIP_SEGMENTS, getSkipAction, SkipSegments } from '@/lib/skipSegments';

interface Props {
  type: 'movie' | 'series';
  imdbId: string;
  season?: number;
  episode?: number;
  activeServer: string;
  iframeRef: RefObject<HTMLIFrameElement>;
  hasNextEpisode?: boolean;
  onNextEpisode?: () => void;
}

const CINESRC_ORIGIN = 'https://cinesrc.st';

export function SkipControls({
  type,
  imdbId,
  season,
  episode,
  activeServer,
  iframeRef,
  hasNextEpisode = false,
  onNextEpisode,
}: Props) {
  const [segments, setSegments] = useState<SkipSegments>(EMPTY_SKIP_SEGMENTS);
  const [playback, setPlayback] = useState({ currentTime: -1, duration: 0 });
  const isCineSrc = activeServer === 'cinesrc';
  const validId = /^tt\d{7,8}$/.test(imdbId);

  useEffect(() => {
    setSegments(EMPTY_SKIP_SEGMENTS);
    setPlayback({ currentTime: -1, duration: 0 });
    if (!isCineSrc || !validId) return;

    const controller = new AbortController();
    const params = new URLSearchParams({ imdbId, type });
    if (type === 'series') {
      params.set('season', String(season));
      params.set('episode', String(episode));
    }
    fetch(`/api/skip-segments?${params}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : EMPTY_SKIP_SEGMENTS)
      .then((data: SkipSegments) => {
        if (!controller.signal.aborted) setSegments(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isCineSrc, validId, imdbId, type, season, episode]);

  useEffect(() => {
    if (!isCineSrc) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== CINESRC_ORIGIN || event.source !== iframeRef.current?.contentWindow) return;
      let data = event.data;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch { return; }
      }
      if (!data || typeof data !== 'object') return;
      if (data.type !== 'cinesrc:timeupdate' && data.type !== 'cinesrc:seeked') return;
      const currentTime = Number(data.currentTime ?? data.data?.currentTime);
      const duration = Number(data.duration ?? data.data?.duration);
      if (!Number.isFinite(currentTime) || currentTime < 0) return;
      setPlayback((previous) => ({
        currentTime,
        duration: Number.isFinite(duration) && duration > 0 ? duration : previous.duration,
      }));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isCineSrc, iframeRef]);

  const action = isCineSrc
    ? getSkipAction(segments, type, playback.currentTime, playback.duration, hasNextEpisode && !!onNextEpisode)
    : null;
  const hasSegments = Object.values(segments).some(Boolean);
  if (!action && !hasSegments) return null;

  const handleSkip = () => {
    if (!action) return;
    if (action.target === 'next') {
      onNextEpisode?.();
      return;
    }
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'cinesrc:command', command: 'seek', args: [action.target] },
      CINESRC_ORIGIN
    );
    setPlayback((previous) => ({ ...previous, currentTime: action.target as number }));
  };

  return (
    <>
      {action && (
        <button type="button" className="vod-skip-action" onClick={handleSkip}>
          {action.label}
          <SkipForward size={18} aria-hidden="true" />
        </button>
      )}
      <a className="vod-skip-credit" href="https://introdb.app/" target="_blank" rel="noopener noreferrer">
        Skip timing data: IntroDB (ODbL)
      </a>
    </>
  );
}
