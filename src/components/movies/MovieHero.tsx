'use client';

import React from 'react';
import Link from 'next/link';
import { Play, Star, Calendar, Info } from 'lucide-react';
import { ITMDBMovie, ISeries } from '@/lib/types';
import { getImageUrl, formatRating, formatYear } from '@/lib/mediaUtils';
import { SafeMediaImage } from '@/components/common/SafeMediaImage';

interface MovieHeroProps {
  movie?: ITMDBMovie;
  series?: ISeries;
  badgeText?: string;
}

export function MovieHero({ movie, series, badgeText }: MovieHeroProps) {
  const item = movie || series;
  if (!item) return null;

  const isSeries = !movie && !!series;
  const href = isSeries ? `/series/${item.id}` : `/movies/${item.id}`;
  const backdropUrl = getImageUrl(
    movie ? movie.backdrop_path || movie.poster_path : series?.backdrop || series?.poster || null,
    'original'
  );
  const rawRating = movie ? movie.vote_average : series?.rating;
  const rawDate = movie ? movie.release_date : series?.year;

  return (
    <section className="explorer-hero" aria-label={`Featured: ${item.title}`}>
      <SafeMediaImage
        src={backdropUrl}
        alt=""
        fill
        priority
        sizes="(min-width: 1440px) 1328px, 100vw"
        className="explorer-hero-bg"
      />
      <div className="explorer-hero-scrim" aria-hidden="true" />
      <div className="explorer-hero-content">
        <div className="explorer-hero-badge">
          {badgeText || (isSeries ? 'FEATURED SERIES' : 'FEATURED BLOCKBUSTER')}
        </div>

        <h2 className="explorer-hero-title">{item.title}</h2>

        <div className="explorer-hero-meta">
          <span className="explorer-hero-rating">
            <Star size={15} fill="currentColor" aria-hidden="true" />
            <span>{formatRating(rawRating)}</span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Calendar size={14} aria-hidden="true" />
            <span>{formatYear(rawDate)}</span>
          </span>
          <span className="spotlight-pill">1080p HD</span>
        </div>

        {item.overview && <p className="explorer-hero-overview">{item.overview}</p>}

        <div className="explorer-hero-actions">
          <Link href={href} className="btn-spotlight-play">
            <Play size={18} fill="currentColor" aria-hidden="true" />
            <span>Watch Now</span>
          </Link>
          <Link href={href} className="btn-spotlight-secondary">
            <Info size={18} aria-hidden="true" />
            <span>Details</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default MovieHero;
