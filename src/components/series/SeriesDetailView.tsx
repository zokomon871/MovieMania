'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Play,
  Plus,
  Check,
  Share2,
  Star,
  Calendar,
  Layers,
  Sparkles,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { ISeries } from '@/lib/types';
import { getImageUrl, formatRating, formatYear, FALLBACK_POSTER } from '@/lib/mediaUtils';
import { SeriesVODPlayer } from '@/components/player/SeriesVODPlayer';
import { EpisodeSelector } from './EpisodeSelector';
import { CastAvatar } from '@/components/common/CastAvatar';
import { NetflixRow, RowMediaItem } from '@/components/home/NetflixRow';
import { useFavorites } from '@/hooks/useFavorites';
import { useWatchHistory } from '@/hooks/useWatchHistory';

interface SeriesDetailViewProps {
  series: ISeries;
  relatedSeries: ISeries[];
}

export function SeriesDetailView({ series, relatedSeries }: SeriesDetailViewProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { history, updateHistory } = useWatchHistory();
  const [copied, setCopied] = useState(false);
  const [isExpandedOverview, setIsExpandedOverview] = useState(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);

  const playerRef = useRef<HTMLDivElement>(null);

  const episodes = series.episodes || [];
  const id = String(series.id);
  const savedItem = history.find((h) => h.id === id);

  const defaultSeason = savedItem?.season ?? (episodes.length > 0 ? episodes[0].season : 1);
  const defaultEpisode = savedItem?.episode ?? (episodes.length > 0 ? episodes[0].episode : 1);

  const [currentSeason, setCurrentSeason] = useState(defaultSeason);
  const [currentEpisode, setCurrentEpisode] = useState(defaultEpisode);

  useEffect(() => {
    if (savedItem?.season && savedItem?.episode && !isPlayerOpen) {
      setCurrentSeason(savedItem.season);
      setCurrentEpisode(savedItem.episode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const inList = isFavorite(id);
  const backdrop = getImageUrl(series.backdrop || series.poster || null, 'original');
  const poster = getImageUrl(series.poster || series.backdrop || null);
  const year = formatYear(series.year);
  const ratingText = formatRating(series.rating);
  const numRating =
    typeof series.rating === 'number' && series.rating > 0
      ? series.rating
      : parseFloat(String(series.rating || 0)) || 0;
  const matchPercent =
    numRating > 0 ? Math.min(99, Math.max(65, Math.round(numRating * 10))) : null;

  const hasPrevInSeason = episodes.some(
    (e) => e.season === currentSeason && e.episode === currentEpisode - 1
  );
  const prevSeasonEpisodes = episodes.filter((e) => e.season === currentSeason - 1);
  const prevSeasonLastEp =
    prevSeasonEpisodes.length > 0 ? prevSeasonEpisodes[prevSeasonEpisodes.length - 1] : null;
  const hasPrev = hasPrevInSeason || !!prevSeasonLastEp;

  const hasNextInSeason = episodes.some(
    (e) => e.season === currentSeason && e.episode === currentEpisode + 1
  );
  const nextSeasonFirstEp = episodes.find(
    (e) => e.season === currentSeason + 1 && e.episode === 1
  );
  const hasNext = hasNextInSeason || !!nextSeasonFirstEp;

  const logEpisodeProgress = useCallback(
    (season: number, episode: number, pct = 15) => {
      updateHistory({
        id,
        type: 'series',
        title: series.title,
        poster: series.poster,
        backdrop: series.backdrop,
        progressPercent: pct,
        season,
        episode,
      });
    },
    [id, series.title, series.poster, series.backdrop, updateHistory]
  );

  const handlePrevEpisode = () => {
    if (hasPrevInSeason) {
      const nextEp = currentEpisode - 1;
      setCurrentEpisode(nextEp);
      logEpisodeProgress(currentSeason, nextEp, 15);
    } else if (prevSeasonLastEp) {
      setCurrentSeason((s) => s - 1);
      setCurrentEpisode(prevSeasonLastEp.episode);
      logEpisodeProgress(currentSeason - 1, prevSeasonLastEp.episode, 15);
    }
  };

  const handleNextEpisode = () => {
    if (hasNextInSeason) {
      const nextEp = currentEpisode + 1;
      setCurrentEpisode(nextEp);
      logEpisodeProgress(currentSeason, nextEp, 15);
    } else if (nextSeasonFirstEp) {
      setCurrentSeason((s) => s + 1);
      setCurrentEpisode(1);
      logEpisodeProgress(currentSeason + 1, 1, 15);
    }
  };

  const handleSelectSeason = (season: number) => {
    setCurrentSeason(season);
    const firstEp = episodes.find((e) => e.season === season);
    if (firstEp) setCurrentEpisode(firstEp.episode);
  };

  const openAndScrollToPlayer = (season: number, episode: number) => {
    setCurrentSeason(season);
    setCurrentEpisode(episode);
    setIsPlayerOpen(true);
    logEpisodeProgress(season, episode, 20);
    setTimeout(() => {
      playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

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

  const currentEpData = episodes.find(
    (e) => e.season === currentSeason && e.episode === currentEpisode
  );
  const uniqueSeasons = Array.from(new Set(episodes.map((e) => e.season)));
  const totalSeasons = uniqueSeasons.length || series.seasonsCount || 1;
  const totalEpisodes = episodes.length;
  const castList = series.cast || [];

  const relatedRowItems: RowMediaItem[] = relatedSeries.map((s) => ({
    id: String(s.id),
    type: 'series',
    title: s.title,
    poster: s.poster,
    backdrop: s.backdrop,
    rating: s.rating,
    year: formatYear(s.year),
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
          <Link href="/series" className="breadcrumb-link">TV Shows</Link>
          <span className="breadcrumb-separator" aria-hidden="true">/</span>
          <span className="breadcrumb-current" aria-current="page">{series.title}</span>
        </nav>

        {/* ─── Unified Cinema Detail Hero Stage ─── */}
        <section className="detail-hero-stage" aria-label={series.title}>
          <div className="detail-poster-card">
            <img
              src={poster}
              alt={`${series.title} poster`}
              onError={(e) => {
                if (e.currentTarget.src !== FALLBACK_POSTER) {
                  e.currentTarget.src = FALLBACK_POSTER;
                }
              }}
            />
          </div>

          <div className="detail-main-col">
            <h1 className="detail-title">{series.title}</h1>

            {series.genres && series.genres.length > 0 && (
              <div className="detail-genres">
                {series.genres.map((g) => (
                  <span key={g} className="detail-genre-tag">{g}</span>
                ))}
              </div>
            )}

            <div className="detail-actions">
              <button
                type="button"
                className="detail-btn-play"
                onClick={() => openAndScrollToPlayer(currentSeason, currentEpisode)}
              >
                <Play size={18} fill="currentColor" aria-hidden="true" />
                <span>
                  {savedItem?.episode
                    ? `Resume S${currentSeason} · E${currentEpisode}`
                    : `Watch S${currentSeason} · E${currentEpisode}`}
                </span>
              </button>

              <button
                type="button"
                className={`detail-action-btn ${inList ? 'in-list' : ''}`}
                aria-pressed={inList}
                onClick={(e) =>
                  toggleFavorite(
                    {
                      id,
                      type: 'series',
                      title: series.title,
                      poster: series.poster,
                      backdrop: series.backdrop,
                      rating: numRating,
                      year,
                    },
                    e
                  )
                }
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
              {ratingText !== 'NR' && (
                <span className="detail-meta-pill detail-meta-pill--rating">
                  <Star size={13} fill="currentColor" aria-hidden="true" />
                  <span>{ratingText} / 10</span>
                </span>
              )}
              <span className="detail-meta-pill">
                <Layers size={13} aria-hidden="true" />
                <span>
                  {totalSeasons} {totalSeasons === 1 ? 'Season' : 'Seasons'}
                </span>
              </span>
              <span className="detail-meta-pill detail-meta-pill--hd">1080p HD</span>
            </div>

            <div>
              <p className={`detail-overview ${!isExpandedOverview ? 'clamped' : ''}`}>
                {series.overview || 'No series synopsis is currently available.'}
              </p>
              {series.overview && series.overview.length > 200 && (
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

          <aside className="detail-spec-box" aria-label="Series details">
            <div className="detail-spec-row">
              <span className="detail-spec-label">Format</span>
              <span className="detail-spec-val">TV Series</span>
            </div>
            <div className="detail-spec-row">
              <span className="detail-spec-label">First Aired</span>
              <span className="detail-spec-val">{year !== 'N/A' ? year : 'Unavailable'}</span>
            </div>
            <div className="detail-spec-row">
              <span className="detail-spec-label">Seasons</span>
              <span className="detail-spec-val">{totalSeasons}</span>
            </div>
            <div className="detail-spec-row">
              <span className="detail-spec-label">Episodes</span>
              <span className="detail-spec-val">
                {totalEpisodes > 0 ? totalEpisodes : 'Streaming'}
              </span>
            </div>
            <div className="detail-spec-row">
              <span className="detail-spec-label">Playback</span>
              <span className="detail-spec-val">Multi-Server Auto</span>
            </div>
          </aside>
        </section>

        {/* ─── Theater Player Stage (Mounted on Play or Episode Click) ─── */}
        {isPlayerOpen && (
          <section
            ref={playerRef}
            className={`theater-section ${lightsOff ? 'lights-off' : ''}`}
            aria-label="Episode player"
          >
            <div className="theater-toolbar">
              <span className="theater-now-label">
                S{currentSeason} E{currentEpisode}: {currentEpData?.title || series.title}
              </span>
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

            <SeriesVODPlayer
              seriesId={series.id}
              tmdbId={series.tmdbId}
              title={currentEpData?.title || series.title}
              season={currentSeason}
              episode={currentEpisode}
              hasPrevEpisode={hasPrev}
              onPrevEpisode={handlePrevEpisode}
              hasNextEpisode={hasNext}
              onNextEpisode={handleNextEpisode}
              onProgress={(pct) => logEpisodeProgress(currentSeason, currentEpisode, pct)}
            />
          </section>
        )}

        {/* ─── Episodes Explorer ─── */}
        {episodes.length > 0 ? (
          <EpisodeSelector
            episodes={episodes}
            currentSeason={currentSeason}
            currentEpisode={currentEpisode}
            onSelectEpisode={openAndScrollToPlayer}
            onSelectSeason={handleSelectSeason}
          />
        ) : (
          <div className="empty-state-card" style={{ padding: '28px 20px' }}>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              Direct stream ready. Select <strong>Watch S{currentSeason} · E{currentEpisode}</strong> above to begin watching.
            </p>
          </div>
        )}

        {/* ─── Cast & Crew Rail ─── */}
        {castList.length > 0 && (
          <section className="cast-section" aria-label="Cast and crew">
            <h2 className="cast-section-title">Cast &amp; Crew</h2>
            <div className="cast-rail">
              {castList.map((actor) => (
                <CastAvatar key={actor} name={actor} role="Starring" size={76} />
              ))}
            </div>
          </section>
        )}

        {/* ─── Related Series Shelf ─── */}
        {relatedRowItems.length > 0 && (
          <div style={{ marginTop: '44px' }}>
            <NetflixRow
              title="More TV Shows Like This"
              icon={<Sparkles size={20} color="var(--accent-text)" />}
              items={relatedRowItems}
              viewAllHref="/series"
            />
          </div>
        )}
      </div>
    </main>
  );
}

export default SeriesDetailView;
