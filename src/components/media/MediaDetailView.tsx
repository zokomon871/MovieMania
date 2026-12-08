'use client';

import React, { useState, useEffect, ReactNode } from 'react';
import Link from 'next/link';
import {
  Play,
  Plus,
  Check,
  Share2,
  Sparkles,
  Star,
  Calendar,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { NetflixRow, RowMediaItem } from '@/components/home/NetflixRow';
import { CastAvatar } from '@/components/common/CastAvatar';
import { SafeMediaImage } from '@/components/common/SafeMediaImage';
import { useFavorites } from '@/hooks/useFavorites';

export interface DetailSpecRow {
  label: string;
  value: string;
}

interface MediaDetailViewProps {
  id: string;
  mediaType: 'movie' | 'series';
  title: string;
  posterUrl: string;
  backdropUrl: string;
  rawPosterPath?: string | null;
  rawBackdropPath?: string | null;
  year: string;
  ratingText: string;
  numericRating: number;
  genres?: string[];
  overview?: string;
  cast?: string[];
  director?: string[];
  specRows: DetailSpecRow[];
  extraMetaPills?: ReactNode;
  playLabel: string;
  onPlayClick: () => void;
  isPlayerOpen: boolean;
  onClosePlayer: () => void;
  theaterLabel: string;
  playerRef: React.RefObject<HTMLDivElement>;
  renderPlayer: () => ReactNode;
  afterPlayerSlot?: ReactNode;
  relatedItems: RowMediaItem[];
  relatedTitle: string;
  breadcrumbParent: { label: string; href: string };
}

export function MediaDetailView({
  id,
  mediaType,
  title,
  posterUrl,
  backdropUrl,
  rawPosterPath,
  rawBackdropPath,
  year,
  ratingText,
  numericRating,
  genres,
  overview,
  cast,
  director,
  specRows,
  extraMetaPills,
  playLabel,
  onPlayClick,
  isPlayerOpen,
  onClosePlayer,
  theaterLabel,
  playerRef,
  renderPlayer,
  afterPlayerSlot,
  relatedItems,
  relatedTitle,
  breadcrumbParent,
}: MediaDetailViewProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [copied, setCopied] = useState(false);
  const [isExpandedOverview, setIsExpandedOverview] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);

  const inList = isFavorite(id);
  const matchPercent =
    numericRating > 0 ? Math.min(99, Math.max(65, Math.round(numericRating * 10))) : null;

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
      // Clipboard API may be blocked in non-secure contexts
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="detail-page-main">
      {lightsOff && <div className="theater-backdrop-dim" onClick={() => setLightsOff(false)} />}

      <div className="watch-bg" aria-hidden="true">
        <SafeMediaImage
          src={backdropUrl}
          alt=""
          fill
          priority
          sizes="100vw"
        />
      </div>

      <div className="container detail-shell">
        <nav className="movie-breadcrumb" aria-label="Breadcrumb">
          <Link href="/" className="breadcrumb-link">Home</Link>
          <span className="breadcrumb-separator" aria-hidden="true">/</span>
          <Link href={breadcrumbParent.href} className="breadcrumb-link">
            {breadcrumbParent.label}
          </Link>
          <span className="breadcrumb-separator" aria-hidden="true">/</span>
          <span className="breadcrumb-current" aria-current="page">{title}</span>
        </nav>

        <section className="detail-hero-stage" aria-label={title}>
          <div className="detail-poster-card">
            <SafeMediaImage
              src={posterUrl}
              alt={`${title} poster`}
              fill
              priority
              sizes="(max-width: 768px) 104px, 220px"
            />
          </div>

          <div className="detail-main-col">
            <h1 className="detail-title">{title}</h1>

            {genres && genres.length > 0 && (
              <div className="detail-genres">
                {genres.map((g) => (
                  <span key={g} className="detail-genre-tag">{g}</span>
                ))}
              </div>
            )}

            <div className="detail-actions">
              <button type="button" className="detail-btn-play" onClick={onPlayClick}>
                <Play size={18} fill="currentColor" aria-hidden="true" />
                <span>{playLabel}</span>
              </button>

              <button
                type="button"
                onClick={(e) =>
                  toggleFavorite(
                    {
                      id,
                      type: mediaType,
                      title,
                      poster: rawPosterPath,
                      backdrop: rawBackdropPath,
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
              {ratingText !== 'NR' && (
                <span className="detail-meta-pill detail-meta-pill--rating">
                  <Star size={13} fill="currentColor" aria-hidden="true" />
                  <span>{ratingText} / 10</span>
                </span>
              )}
              {extraMetaPills}
              <span className="detail-meta-pill detail-meta-pill--hd">1080p HD</span>
            </div>

            <div>
              <p className={`detail-overview ${!isExpandedOverview ? 'clamped' : ''}`}>
                {overview || 'No synopsis is currently available for this title.'}
              </p>
              {overview && overview.length > 200 && (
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

          <aside className="detail-spec-box" aria-label={`${mediaType === 'series' ? 'Series' : 'Movie'} details`}>
            {specRows.map((row) => (
              <div key={row.label} className="detail-spec-row">
                <span className="detail-spec-label">{row.label}</span>
                <span className="detail-spec-val">{row.value}</span>
              </div>
            ))}
          </aside>
        </section>

        {isPlayerOpen && (
          <section
            ref={playerRef}
            className={`theater-section ${lightsOff ? 'lights-off' : ''}`}
            aria-label="Video player"
          >
            <div className="theater-toolbar">
              <span className="theater-now-label">{theaterLabel}</span>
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
                    onClosePlayer();
                  }}
                  className="theater-tool-btn"
                >
                  <X size={14} aria-hidden="true" />
                  <span>Close Player</span>
                </button>
              </div>
            </div>

            {renderPlayer()}
          </section>
        )}

        {afterPlayerSlot}

        {((cast && cast.length > 0) || (director && director.length > 0)) && (
          <section className="cast-section" aria-label="Cast and crew">
            <h2 className="cast-section-title">Cast &amp; Crew</h2>
            <div className="cast-rail">
              {cast?.map((actor) => (
                <CastAvatar key={actor} name={actor} role="Starring" size={76} />
              ))}
              {director?.map((dir) => (
                <CastAvatar key={`dir-${dir}`} name={dir} role="Director" size={76} />
              ))}
            </div>
          </section>
        )}

        {relatedItems.length > 0 && (
          <div style={{ marginTop: '44px' }}>
            <NetflixRow
              title={relatedTitle}
              icon={<Sparkles size={20} color="var(--accent-text)" />}
              items={relatedItems}
              viewAllHref={breadcrumbParent.href}
            />
          </div>
        )}
      </div>
    </main>
  );
}
