'use client';

import React from 'react';
import Link from 'next/link';
import { Star, Play, Layers, Plus, Check } from 'lucide-react';
import { ISeries } from '@/lib/types';
import { getImageUrl, formatRating, FALLBACK_POSTER } from '@/lib/mediaUtils';
import { useFavorites } from '@/hooks/useFavorites';

interface SeriesCardProps {
  series: ISeries;
  rank?: number;
  onSelect?: (series: ISeries) => void;
}

export function SeriesCard({ series, rank, onSelect }: SeriesCardProps) {
  const poster = getImageUrl(series.poster || series.backdrop || null);
  const { isFavorite, toggleFavorite } = useFavorites();
  const id = String(series.id);
  const inList = isFavorite(id);

  const handleClick = (e: React.MouseEvent) => {
    if (onSelect) {
      e.preventDefault();
      onSelect(series);
    }
  };

  return (
    <article className="netflix-card is-grid">
      <Link
        href={`/series/${series.id}`}
        prefetch
        onClick={handleClick}
        className="netflix-card-link"
      >
        <div className="netflix-card-poster">
          <img
            src={poster}
            alt={series.title}
            loading="lazy"
            onError={(e) => {
              if (e.currentTarget.src !== FALLBACK_POSTER) {
                e.currentTarget.src = FALLBACK_POSTER;
              }
            }}
          />

          <div className="netflix-card-badge">
            {rank !== undefined ? `#${rank}` : 'SERIES'}
          </div>

          {series.seasonsCount && series.seasonsCount > 1 && (
            <div className="media-season-pill">
              <Layers size={11} color="var(--accent-text)" aria-hidden="true" />
              <span>{series.seasonsCount}S</span>
            </div>
          )}

          <div className="movie-card-overlay" aria-hidden="true">
            <div className="movie-play-btn">
              <Play size={18} fill="currentColor" style={{ marginLeft: '2px' }} />
            </div>
          </div>
        </div>

        <div className="netflix-card-info">
          <h3 className="netflix-card-title" title={series.title}>
            {series.title}
          </h3>
          <div className="netflix-card-meta">
            <span>{series.year || 'Series'}</span>
            <span className="netflix-card-rating">
              <Star size={11} fill="currentColor" aria-hidden="true" />
              <span>{formatRating(series.rating)}</span>
            </span>
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={(e) =>
          toggleFavorite(
            {
              id,
              type: 'series',
              title: series.title,
              poster: series.poster,
              backdrop: series.backdrop,
              rating: series.rating,
              year: series.year,
            },
            e
          )
        }
        className={`card-action-btn ${inList ? 'active' : ''}`}
        aria-pressed={inList}
        aria-label={inList ? `Remove ${series.title} from My List` : `Add ${series.title} to My List`}
      >
        {inList ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
      </button>
    </article>
  );
}

export default SeriesCard;
