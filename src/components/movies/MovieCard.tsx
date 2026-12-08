'use client';

import React from 'react';
import Link from 'next/link';
import { Star, Play, Plus, Check } from 'lucide-react';
import { ITMDBMovie } from '@/lib/types';
import { getImageUrl, formatRating, formatYear } from '@/lib/mediaUtils';
import { SafeMediaImage } from '@/components/common/SafeMediaImage';
import { useFavorites } from '@/hooks/useFavorites';

interface MovieCardProps {
  movie: ITMDBMovie;
  rank?: number;
  onSelect?: (movie: ITMDBMovie) => void;
}

export function MovieCard({ movie, rank, onSelect }: MovieCardProps) {
  const poster = getImageUrl(movie.poster_path);
  const year = formatYear(movie.release_date);
  const { isFavorite, toggleFavorite } = useFavorites();
  const id = String(movie.id);
  const inList = isFavorite(id);

  const handleClick = (e: React.MouseEvent) => {
    if (onSelect) {
      e.preventDefault();
      onSelect(movie);
    }
  };

  return (
    <article className="netflix-card is-grid">
      <Link
        href={`/movies/${movie.id}`}
        prefetch
        onClick={handleClick}
        className="netflix-card-link"
      >
        <div className="netflix-card-poster">
          <SafeMediaImage
            src={poster}
            alt={movie.title}
            fill
            sizes="(max-width: 500px) 46vw, (max-width: 768px) 160px, 190px"
          />

          <div className="netflix-card-badge">
            {rank !== undefined ? `#${rank}` : 'HD'}
          </div>

          <div className="movie-card-overlay" aria-hidden="true">
            <div className="movie-play-btn">
              <Play size={18} fill="currentColor" style={{ marginLeft: '2px' }} />
            </div>
          </div>
        </div>

        <div className="netflix-card-info">
          <h3 className="netflix-card-title" title={movie.title}>
            {movie.title}
          </h3>
          <div className="netflix-card-meta">
            <span>{year}</span>
            <span className="netflix-card-rating">
              <Star size={11} fill="currentColor" aria-hidden="true" />
              <span>{formatRating(movie.vote_average)}</span>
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
              type: 'movie',
              title: movie.title,
              poster: movie.poster_path,
              backdrop: movie.backdrop_path,
              rating: movie.vote_average,
              year,
            },
            e
          )
        }
        className={`card-action-btn ${inList ? 'active' : ''}`}
        aria-pressed={inList}
        aria-label={inList ? `Remove ${movie.title} from My List` : `Add ${movie.title} to My List`}
      >
        {inList ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
      </button>
    </article>
  );
}
