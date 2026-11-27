'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Play,
  Info,
  Plus,
  Check,
  Volume2,
  VolumeX,
  Sparkles,
  Pause,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { IChannel } from '@/lib/types';
import { useFavorites } from '@/hooks/useFavorites';
import { useGlobalPlayer } from '@/context/PlayerContext';

export interface BillboardItem {
  id: string;
  type: 'movie' | 'series' | 'channel';
  title: string;
  overview: string;
  backdrop: string;
  poster?: string;
  rating?: number;
  year?: string;
  badge?: string;
  category?: string;
  streamUrl?: string;
  trailerKey?: string;
  maturity?: string;
}

export const DEFAULT_BILLBOARD_SLIDES: BillboardItem[] = [
  {
    id: 'tt15239678',
    type: 'movie',
    title: 'Dune: Part Two',
    overview:
      'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.',
    backdrop: 'https://image.tmdb.org/t/p/original/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    rating: 8.6,
    year: '2024',
    badge: '#1 IN MOVIES TODAY',
    category: 'Sci-Fi • Adventure',
    trailerKey: 'Way9Dexny3w',
    maturity: '16+',
  },
  {
    id: 'tt0903747',
    type: 'series',
    title: 'Breaking Bad',
    overview:
      "A high school chemistry teacher diagnosed with inoperable lung cancer turns to manufacturing methamphetamine to secure his family's future.",
    backdrop: 'https://image.tmdb.org/t/p/original/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
    rating: 9.5,
    year: '2008 - 2013',
    badge: 'ALL TIME TOP RATED',
    category: 'Crime • Drama • Thriller',
    trailerKey: 'HhesaQXLuRY',
    maturity: 'TV-MA',
  },
  {
    id: 'redbulltv.us',
    type: 'channel',
    title: 'Red Bull TV HD',
    overview:
      'Extreme sports, live motorsport championships, cliff diving, and global adventure broadcasts streaming live 24/7.',
    backdrop:
      'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?q=80&w=1920&auto=format&fit=crop',
    rating: 9.1,
    year: 'LIVE',
    badge: 'FEATURED LIVE BROADCAST',
    category: 'Extreme Sports • 1080p',
    streamUrl: 'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8',
    maturity: '13+',
  },
];

interface Props {
  slides?: BillboardItem[];
  onPlayChannel?: (channel: IChannel) => void;
}

export function NetflixBillboard({ slides, onPlayChannel }: Props) {
  const activeSlides = slides && slides.length > 0 ? slides : DEFAULT_BILLBOARD_SLIDES;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [allowTrailer, setAllowTrailer] = useState(false);

  const { isFavorite, toggleFavorite } = useFavorites();
  const { openChannel } = useGlobalPlayer();

  const safeIndex = currentIndex % activeSlides.length;
  const current = activeSlides[safeIndex] || DEFAULT_BILLBOARD_SLIDES[0];
  const inFavorites = isFavorite(current.id);
  const matchScore = Math.min(99, Math.max(70, Math.round((current.rating || 8.4) * 10)));

  // Only enable background trailer iframe on desktop & when reduced-motion is NOT requested
  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopQuery = window.matchMedia('(min-width: 769px)');
    const update = () => {
      setAllowTrailer(!motionQuery.matches && desktopQuery.matches);
      if (motionQuery.matches) {
        setIsAutoPaused(true);
      }
    };
    update();
    motionQuery.addEventListener('change', update);
    desktopQuery.addEventListener('change', update);
    return () => {
      motionQuery.removeEventListener('change', update);
      desktopQuery.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    setIsPlayingVideo(false);
    if (!allowTrailer || !current.trailerKey || isAutoPaused) return;
    const videoTimer = setTimeout(() => setIsPlayingVideo(true), 1200);
    return () => clearTimeout(videoTimer);
  }, [safeIndex, current.trailerKey, allowTrailer, isAutoPaused]);

  useEffect(() => {
    if (activeSlides.length <= 1 || isAutoPaused) return;
    const slideTimer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
    }, 16000);
    return () => clearInterval(slideTimer);
  }, [activeSlides.length, isAutoPaused]);

  const handlePlay = (e: React.MouseEvent) => {
    if (current.type === 'channel') {
      e.preventDefault();
      const ch: IChannel = {
        id: current.id,
        name: current.title,
        country: 'Global',
        categories: [current.category || 'Sports'],
        is_nsfw: false,
        logo: current.poster,
        streams: [
          {
            channel: current.id,
            url: current.streamUrl || 'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8',
          },
        ],
      };
      if (onPlayChannel) onPlayChannel(ch);
      else openChannel(ch);
    }
  };

  const playHref =
    current.type === 'movie'
      ? `/movies/${current.id}`
      : current.type === 'series'
      ? `/series/${current.id}`
      : '/#live-directory';

  const youtubeEmbedUrl =
    allowTrailer && current.trailerKey && !isAutoPaused
      ? `https://www.youtube-nocookie.com/embed/${current.trailerKey}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=0&loop=1&playlist=${current.trailerKey}&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1`
      : null;

  return (
    <section
      className="spotlight-billboard"
      style={{ backgroundImage: `url(${current.backdrop})` }}
      aria-label="Featured spotlight"
    >
      {youtubeEmbedUrl && (
        <div className="spotlight-video-wrap" aria-hidden="true">
          <iframe
            key={`${current.trailerKey}-${isMuted}`}
            src={youtubeEmbedUrl}
            title={`${current.title} trailer preview`}
            className="spotlight-video"
            tabIndex={-1}
            allow="autoplay; encrypted-media; picture-in-picture"
            style={{ opacity: isPlayingVideo ? 1 : 0 }}
          />
        </div>
      )}

      <div className="spotlight-vignette" aria-hidden="true" />

      <div className="container spotlight-inner">
        <div className="spotlight-content">
          {current.badge && (
            <div className="spotlight-badge">
              <Sparkles size={13} color="var(--accent-text)" aria-hidden="true" />
              <span>{current.badge}</span>
            </div>
          )}

          <h1 className="spotlight-title">{current.title}</h1>

          <div className="spotlight-meta">
            <span className="spotlight-match">{matchScore}% Match</span>
            {current.year && <span>{current.year}</span>}
            <span className="spotlight-pill">
              {current.type === 'channel' ? 'LIVE HD' : 'ULTRA HD'}
            </span>
            {current.category && <span>• {current.category}</span>}
          </div>

          <p className="spotlight-desc">{current.overview}</p>

          <div className="spotlight-actions">
            <Link href={playHref} onClick={handlePlay} className="btn-spotlight-play">
              <Play size={19} fill="currentColor" aria-hidden="true" />
              <span>{current.type === 'channel' ? 'Watch Live' : 'Watch Now'}</span>
            </Link>

            <Link href={playHref} prefetch className="btn-spotlight-secondary">
              <Info size={19} aria-hidden="true" />
              <span>Details</span>
            </Link>

            <button
              type="button"
              onClick={(e) =>
                toggleFavorite(
                  {
                    id: current.id,
                    type: current.type,
                    title: current.title,
                    backdrop: current.backdrop,
                    poster: current.poster,
                    rating: current.rating,
                    year: current.year,
                    category: current.category,
                    streams: current.streamUrl
                      ? [{ channel: current.id, url: current.streamUrl }]
                      : undefined,
                  },
                  e
                )
              }
              className="btn-spotlight-secondary btn-spotlight-icon"
              aria-pressed={inFavorites}
              aria-label={inFavorites ? `Remove ${current.title} from My List` : `Add ${current.title} to My List`}
            >
              {inFavorites ? (
                <Check size={20} color="var(--status-match)" aria-hidden="true" />
              ) : (
                <Plus size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="spotlight-controls-col">
          <div className="spotlight-utility-row">
            {activeSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length)
                  }
                  className="spotlight-circle-btn"
                  aria-label="Previous featured slide"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsAutoPaused((p) => !p)}
                  className="spotlight-circle-btn"
                  aria-pressed={isAutoPaused}
                  aria-label={isAutoPaused ? 'Resume slide rotation' : 'Pause slide rotation'}
                >
                  {isAutoPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => (prev + 1) % activeSlides.length)}
                  className="spotlight-circle-btn"
                  aria-label="Next featured slide"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </>
            )}

            {allowTrailer && current.trailerKey && !isAutoPaused && (
              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                className="spotlight-circle-btn"
                aria-pressed={!isMuted}
                aria-label={isMuted ? 'Unmute trailer preview' : 'Mute trailer preview'}
              >
                {isMuted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
              </button>
            )}

            <div className="spotlight-maturity-pill">{current.maturity || '16+'}</div>
          </div>

          {activeSlides.length > 1 && (
            <div className="spotlight-dots" role="tablist" aria-label="Spotlight slides">
              {activeSlides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`Show slide ${idx + 1}: ${slide.title}`}
                  onClick={() => setCurrentIndex(idx)}
                  className={`spotlight-dot-btn ${idx === safeIndex ? 'active' : ''}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default NetflixBillboard;
