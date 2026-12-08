'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Clapperboard, Pause, Play, Plus, Star, X } from 'lucide-react';
import { AccessibleModal } from '@/components/common/AccessibleModal';
import { SafeMediaImage } from '@/components/common/SafeMediaImage';
import { useFavorites } from '@/hooks/useFavorites';
import { useGlobalPlayer } from '@/context/PlayerContext';
import { getImageUrl, formatRating, FALLBACK_SPORTS_BACKDROP } from '@/lib/mediaUtils';
import { IChannel } from '@/lib/types';

export interface BillboardItem {
  id: string;
  type: 'movie' | 'series' | 'channel';
  title: string;
  overview: string;
  backdrop: string;
  poster?: string;
  rating?: number;
  year?: string;
  category?: string;
  channel?: IChannel;
  trailerKey?: string;
}

export const SPORTS_BACKDROP = FALLBACK_SPORTS_BACKDROP;

export const DEFAULT_BILLBOARD_SLIDES: BillboardItem[] = [
  {
    id: 'tt15239678',
    type: 'movie',
    title: 'Dune: Part Two',
    overview: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.',
    backdrop: '/media/dune-part-two-wide.jpg',
    poster: '/media/dune-part-two-poster.jpg',
    year: '2024',
    category: 'Sci-Fi · Adventure',
    trailerKey: 'Way9Dexny3w',
  },
  {
    id: 'tt0903747',
    type: 'series',
    title: 'Breaking Bad',
    overview: 'A high school chemistry teacher facing a terminal diagnosis teams up with a former student to secure his family’s future.',
    backdrop: '/media/breaking-bad-wide.jpg',
    poster: '/media/breaking-bad-poster.jpg',
    year: '2008–2013',
    category: 'Crime · Drama',
    trailerKey: 'HhesaQXLuRY',
  },
  {
    id: 'redbulltv.us',
    type: 'channel',
    title: 'Red Bull TV HD',
    overview: 'Watch live motorsport, cliff diving and adventure sports from around the world.',
    backdrop: FALLBACK_SPORTS_BACKDROP,
    category: 'Extreme sports',
    channel: {
      id: 'redbulltv.us',
      name: 'Red Bull TV HD',
      country: 'US',
      categories: ['Sports'],
      is_nsfw: false,
      streams: [{ channel: 'redbulltv.us', url: 'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8' }],
    },
  },
];

interface Props {
  slides?: BillboardItem[];
  onPlayChannel?: (channel: IChannel) => void;
}

export function NetflixBillboard({ slides, onPlayChannel }: Props) {
  const items = slides?.length ? slides : DEFAULT_BILLBOARD_SLIDES;
  const [index, setIndex] = useState(0);
  const [rotating, setRotating] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hasFocusWithin, setHasFocusWithin] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { openChannel } = useGlobalPlayer();

  const activeIndex = index % items.length;
  const current = items[activeIndex];
  const saved = isFavorite(current.id);
  const channel = current.channel;
  const artwork = getImageUrl(current.backdrop, 'original');

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    setRotating(!motion.matches);
    const update = () => {
      if (motion.matches) setRotating(false);
    };
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!rotating || hovered || hasFocusWithin || trailerOpen || items.length < 2) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((previous) => (previous + 1) % items.length);
    }, 16000);
    return () => window.clearInterval(timer);
  }, [rotating, hovered, hasFocusWithin, trailerOpen, items.length]);

  function showSlide(next: number) {
    setRotating(false);
    setIndex((next + items.length) % items.length);
  }

  return (
    <div className="container spotlight-frame">
      <section
        className="spotlight-billboard"
        aria-label="Featured titles carousel"
        aria-roledescription="carousel"
        onFocus={() => setHasFocusWithin(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setHasFocusWithin(false);
          }
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <SafeMediaImage
          src={artwork}
          alt=""
          fill
          sizes="(min-width: 1440px) 1328px, 100vw"
          priority={activeIndex === 0}
          fallbackSrc={FALLBACK_SPORTS_BACKDROP}
          className="spotlight-art"
        />
        <div className="spotlight-vignette" aria-hidden="true" />

        <div
          className="spotlight-inner"
          role="group"
          aria-roledescription="slide"
          aria-label={`Slide ${activeIndex + 1} of ${items.length}: ${current.title}`}
        >
          <div className="spotlight-content" aria-live={rotating ? 'off' : 'polite'} aria-atomic="true">
            <div className="spotlight-badge">
              {channel ? 'Featured live channel' : current.type === 'series' ? 'Featured series' : 'Featured film'}
            </div>
            <h1 className="spotlight-title">{current.title}</h1>
            <div className="spotlight-meta">
              {!!current.rating && current.rating > 0 && (
                <span className="spotlight-rating" aria-label={`Rated ${formatRating(current.rating)} out of 10`}>
                  <Star size={15} fill="currentColor" aria-hidden="true" /> {formatRating(current.rating)}
                </span>
              )}
              {current.year && <span>{current.year}</span>}
              {current.category && <span>{current.category}</span>}
            </div>
            {current.overview && <p className="spotlight-desc">{current.overview}</p>}
          </div>

          <div className="spotlight-actions">
            {channel ? (
              <button
                type="button"
                onClick={() => (onPlayChannel || openChannel)(channel)}
                className="btn-spotlight-play"
              >
                <Play size={18} fill="currentColor" aria-hidden="true" /> Watch live
              </button>
            ) : (
              <Link href={`/${current.type === 'series' ? 'series' : 'movies'}/${current.id}`} className="btn-spotlight-play">
                <Play size={18} fill="currentColor" aria-hidden="true" />
                {current.type === 'series' ? 'Watch series' : 'Watch movie'}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              aria-label={`${saved ? 'Remove' : 'Add'} ${current.title} ${saved ? 'from' : 'to'} My List`}
              aria-pressed={saved}
              className="btn-spotlight-secondary"
              onClick={(event) =>
                toggleFavorite(
                  {
                    id: current.id,
                    type: current.type,
                    title: current.title,
                    poster: current.poster,
                    backdrop: current.backdrop,
                    year: current.year,
                    rating: current.rating,
                    category: current.category,
                    country: channel?.country,
                    streams: channel?.streams,
                  },
                  event
                )
              }
            >
              {saved ? <Check size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
              My List
            </button>
            {current.trailerKey && (
              <button
                type="button"
                className="spotlight-trailer-btn"
                onClick={() => {
                  setRotating(false);
                  setTrailerOpen(true);
                }}
              >
                <Clapperboard size={18} aria-hidden="true" /> Trailer
              </button>
            )}
          </div>
        </div>

        {items.length > 1 && (
          <div className="spotlight-controls">
            <div className="spotlight-dots" role="group" aria-label="Choose featured title">
              {items.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Show slide ${i + 1}: ${slide.title}`}
                  aria-pressed={i === activeIndex}
                  onClick={() => showSlide(i)}
                  className="spotlight-dot-btn"
                />
              ))}
            </div>
            <div className="spotlight-utility-row">
              <button
                type="button"
                onClick={() => showSlide(activeIndex - 1)}
                className="spotlight-circle-btn"
                aria-label="Previous featured title"
              >
                <ChevronLeft size={19} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setRotating((value) => !value)}
                className="spotlight-circle-btn"
                aria-pressed={!rotating}
                aria-label={rotating ? 'Pause automatic slide rotation' : 'Resume automatic slide rotation'}
              >
                {rotating ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={() => showSlide(activeIndex + 1)}
                className="spotlight-circle-btn"
                aria-label="Next featured title"
              >
                <ChevronRight size={19} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      <AccessibleModal isOpen={trailerOpen} onClose={() => setTrailerOpen(false)} ariaLabel={`${current.title} trailer`}>
        <div className="modal-card trailer-dialog">
          <div className="modal-header">
            <h2 className="modal-title">{current.title} trailer</h2>
            <button
              type="button"
              className="modal-close-btn"
              aria-label="Close trailer"
              onClick={() => setTrailerOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {trailerOpen && current.trailerKey && (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${current.trailerKey}?autoplay=1&playsinline=1`}
              title={`${current.title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      </AccessibleModal>
    </div>
  );
}

export default NetflixBillboard;
