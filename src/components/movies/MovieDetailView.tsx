'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Play,
  Plus,
  Check,
  Share2,
  Sparkles,
  Star,
  Calendar,
  ShieldCheck,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { ITMDBMovie } from '@/lib/types';
import { getImageUrl, formatRating, formatYear, FALLBACK_POSTER } from '@/lib/mediaUtils';
import { VODPlayer } from '@/components/player/VODPlayer';
import { NetflixRow, RowMediaItem } from '@/components/home/NetflixRow';
import { CastAvatar } from '@/components/common/CastAvatar';
import { useFavorites } from '@/hooks/useFavorites';
import { useWatchHistory } from '@/hooks/useWatchHistory';

interface MovieDetailViewProps {
  movie: ITMDBMovie;
  relatedMovies: ITMDBMovie[];
}

export function MovieDetailView({ movie, relatedMovies }: MovieDetailViewProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { history, updateHistory } = useWatchHistory();
  const [copied, setCopied] = useState(false);
  const [isExpandedOverview, setIsExpandedOverview] = useState(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);

  const id = movie.id.toString();
  const inList = isFavorite(id);
  const existingProgress = history.find((h) => h.id === id)?.progressPercent;

  const backdrop = getImageUrl(movie.backdrop_path || movie.poster_path, 'original');
  const poster = getImageUrl(movie.poster_path || movie.backdrop_path);
  const year = formatYear(movie.release_date);
  const rating = formatRating(movie.vote_average);
  const numericRating =
    typeof movie.vote_average === 'number'
      ? movie.vote_average
      : parseFloat(String(movie.vote_average || 0)) || 0;
  const matchPercent =
    numericRating > 0 ? Math.min(99, Math.max(65, Math.round(numericRating * 10))) : null;

  const handleOpenPlayer = () => {
    setIsPlayerOpen(true);
    updateHistory({
      id,
      type: 'movie',
      title: movie.title,
      poster: movie.poster_path,
      backdrop: movie.backdrop_path,
      progressPercent: existingProgress || 12,
    });
    setTimeout(() => {
      playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleProgress = useCallback(
    (percent: number) => {
      updateHistory({
        id,
        type: 'movie',
        title: movie.title,
        poster: movie.poster_path,
        backdrop: movie.backdrop_path,
        progressPercent: percent,
      });
    },
    [id, movie.title, movie.poster_path, movie.backdrop_path, updateHistory]
  );

  useEffect(() => {
    if (!lightsOff) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightsOff(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [lightsOff]);

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked
    }
  };

  const relatedRowItems: RowMediaItem[] = relatedMovies.map((m) => ({
    id: String(m.id),
    type: 'movie',
    title: m.title,
    poster: m.poster_path,
    backdrop: m.backdrop_path,
    rating: m.vote_average,
    year: formatYear(m.release_date),
  }));

  return (
    <main id="main-content" tabIndex={-1} className="detail-page-main">
      {lightsOff && <div className="theater-backdrop-dim" onClick={() => setLightsOff(false)} />}

      <div className="watch-bg" aria-hidden="true">
        <img
          src={backdrop}
          alt=""
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_POSTER;
          }}
        />
      </div>

      <div className="container detail-shell">
        <nav className="movie-breadcrumb" aria-label="Breadcrumb">
          <Link href="/" className="breadcrumb-link">Home</Link>
          <span className="breadcrumb-separator" aria-hidden="true">/</span>
          <Link href="/movies" className="breadcrumb-link">Movies</Link>
          <span className="breadcrumb-separator" aria-hidden="true">/</span>
          <span className="breadcrumb-current" aria-current="page">{movie.title}</span>
        </nav>

        {/* ─── Unified Cinema Detail Hero Stage ─── */}
        <section className="detail-hero-stage" aria-label={movie.title}>
          <div className="detail-poster-card">
            <img
              src={poster}
              alt={`${movie.title} poster`}
              onError={(e) => {
                if (e.currentTarget.src !== FALLBACK_POSTER) {
                  e.currentTarget.src = FALLBACK_POSTER;
                }
              }}
            />
          </div>

          <div className="detail-main-col">
            <h1 className="detail-title">{movie.title}</h1>

            {movie.genres && movie.genres.length > 0 && (
              <div className="detail-genres">
                {movie.genres.map((g) => (
                  <span key={g} className="detail-genre-tag">{g}</span>
                ))}
              </div>
            )}

            <div className="detail-actions">
              <button
                type="button"
                className="detail-btn-play"
                onClick={handleOpenPlayer}
              >
                <Play size={18} fill="currentColor" aria-hidden="true" />
                <span>{existingProgress ? 'Resume Movie' : 'Watch Now'}</span>
              </button>

              <button
                type="button"
                onClick={(e) =>
                  toggleFavorite(
                    {
                      id,
                      type: 'movie',
                      title: movie.title,
                      poster: movie.poster_path,
                      backdrop: movie.backdrop_path,
                      rating: numericRating,
                      year,
                    },
                    e
                  )
                }
                className={`detail-action-btn ${inList ? 'in-list' : ''}`}
                aria-pressed={inList}
              >
                {inList ? <Check size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
                <span>{inList ? 'In My List' : 'My List'}</span>
              </button>

              <button type="button" onClick={handleShare} className="detail-action-btn">
                <Share2 size={17} aria-hidden="true" />
                <span>{copied ? 'Link Copied' : 'Share'}</span>
              </button>
            </div>

            <div className="detail-meta-pills">
              {matchPercent !== null && (
                <span className="detail-meta-pill detail-meta-pill--match">{matchPercent}% Match</span>
              )}
              {year !== 'N/A' && (
                <span className="detail-meta-pill">
                  <Calendar size={13} aria-hidden="true" />
                  <span>{year}</span>
                </span>
              )}
              {rating !== 'NR' && (
                <span className="detail-meta-pill detail-meta-pill--rating">
                  <Star size={13} fill="currentColor" aria-hidden="true" />
                  <span>{rating} / 10</span>
                </span>
              )}
              <span className="detail-meta-pill detail-meta-pill--hd">1080p HD</span>
              <span className="detail-meta-pill">
                <ShieldCheck size={13} aria-hidden="true" />
                <span>5 Mirrors</span>
              </span>
            </div>

            <div>
              <p className={`detail-overview ${!isExpandedOverview ? 'clamped' : ''}`}>
                {movie.overview || 'No synopsis is currently available for this title.'}
              </p>
              {movie.overview && movie.overview.length > 200 && (
                <button
                  type="button"
                  onClick={() => setIsExpandedOverview((prev) => !prev)}
                  className="detail-readmore-btn"
                >
                  {isExpandedOverview ? 'Show less' : 'Read more'}
                </button>
              )}
            </div>
          </div>

          <aside className="detail-spec-box" aria-label="Movie details">
            <div className="detail-spec-row">
              <span className="detail-spec-label">Format</span>
              <span className="detail-spec-val">Feature Film</span>
            </div>
            <div className="detail-spec-row">
              <span className="detail-spec-label">Release</span>
              <span className="detail-spec-val">{year !== 'N/A' ? year : 'Unavailable'}</span>
            </div>
            <div className="detail-spec-row">
              <span className="detail-spec-label">Rating</span>
              <span className="detail-spec-val">{rating !== 'NR' ? `${rating} / 10` : 'Unrated'}</span>
            </div>
            <div className="detail-spec-row">
              <span className="detail-spec-label">Playback</span>
              <span className="detail-spec-val">Multi-Server Auto</span>
            </div>
            {movie.director && movie.director.length > 0 && (
              <div className="detail-spec-row">
                <span className="detail-spec-label">Director</span>
                <span className="detail-spec-val">{movie.director[0]}</span>
              </div>
            )}
          </aside>
        </section>

        {/* ─── Theater Player Stage (Mounted on Play) ─── */}
        {isPlayerOpen && (
          <section
            ref={playerRef}
            className={`theater-section ${lightsOff ? 'lights-off' : ''}`}
            aria-label="Video player"
          >
            <div className="theater-toolbar">
              <span className="theater-now-label">Now Playing: {movie.title}</span>
              <div className="theater-toolbar-btns">
                <button
                  type="button"
                  onClick={() => setLightsOff((l) => !l)}
                  className={`theater-tool-btn ${lightsOff ? 'active' : ''}`}
                  aria-pressed={lightsOff}
                >
                  {lightsOff ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
                  <span>{lightsOff ? 'Lights On' : 'Theater Mode'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightsOff(false);
                    setIsPlayerOpen(false);
                  }}
                  className="theater-tool-btn"
                >
                  <X size={14} aria-hidden="true" />
                  <span>Close Player</span>
                </button>
              </div>
            </div>

            <VODPlayer
              imdbId={movie.id}
              tmdbId={movie.tmdbId}
              title={movie.title}
              onProgress={handleProgress}
            />
          </section>
        )}

        {/* ─── Cast & Crew Rail ─── */}
        {((movie.cast && movie.cast.length > 0) || (movie.director && movie.director.length > 0)) && (
          <section className="cast-section" aria-label="Cast and crew">
            <h2 className="cast-section-title">Cast &amp; Crew</h2>
            <div className="cast-rail">
              {movie.cast?.map((actor) => (
                <CastAvatar key={actor} name={actor} role="Starring" size={76} />
              ))}
              {movie.director?.map((dir) => (
                <CastAvatar key={`dir-${dir}`} name={dir} role="Director" size={76} />
              ))}
            </div>
          </section>
        )}

        {/* ─── Related Movies ─── */}
        {relatedRowItems.length > 0 && (
          <div style={{ marginTop: '44px' }}>
            <NetflixRow
              title="More Movies Like This"
              icon={<Sparkles size={20} color="var(--accent-text)" />}
              items={relatedRowItems}
              viewAllHref="/movies"
            />
          </div>
        )}
      </div>
    </main>
  );
}

export default MovieDetailView;
