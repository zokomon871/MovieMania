'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Play, Plus, Check, Star, X } from 'lucide-react';
import { IChannel } from '@/lib/types';
import { getImageUrl, formatRating, FALLBACK_POSTER } from '@/lib/mediaUtils';
import { useFavorites } from '@/hooks/useFavorites';
import { useGlobalPlayer } from '@/context/PlayerContext';

export interface RowMediaItem {
  id: string;
  type: 'movie' | 'series' | 'channel' | 'history';
  title: string;
  poster?: string | null;
  backdrop?: string | null;
  rating?: number;
  year?: string;
  categories?: string[];
  progressPercent?: number;
  season?: number;
  episode?: number;
  channelData?: IChannel;
}

interface Props {
  title: string;
  icon?: React.ReactNode;
  items: RowMediaItem[];
  isTop10?: boolean;
  isContinueWatching?: boolean;
  viewAllHref?: string;
  onPlayChannel?: (channel: IChannel) => void;
  onRemoveHistory?: (id: string, e: React.MouseEvent) => void;
}

function Top10RankSvg({ rank }: { rank: number }) {
  return (
    <svg
      className="netflix-top10-svg"
      viewBox="0 0 92 120"
      aria-hidden="true"
      focusable="false"
    >
      <text
        x={rank === 10 ? '44' : '48'}
        y="108"
        textAnchor="middle"
        fontFamily="var(--font-display), Impact, sans-serif"
        fontSize={rank === 10 ? '96' : '116'}
        fontWeight="900"
        letterSpacing={rank === 10 ? '-6' : '0'}
        fill="#0c0e14"
        stroke="rgba(255,255,255,0.42)"
        strokeWidth="3.5"
      >
        {rank}
      </text>
    </svg>
  );
}

export function NetflixRow({
  title,
  icon,
  items,
  isTop10 = false,
  isContinueWatching = false,
  viewAllHref,
  onPlayChannel,
  onRemoveHistory,
}: Props) {
  const sliderRef = useRef<HTMLDivElement>(null);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { openChannel } = useGlobalPlayer();

  if (!items || items.length === 0) return null;

  const scroll = (direction: 'left' | 'right') => {
    if (!sliderRef.current) return;
    const offset = sliderRef.current.clientWidth * 0.78;
    sliderRef.current.scrollBy({
      left: direction === 'left' ? -offset : offset,
      behavior: 'smooth',
    });
  };

  return (
    <section className="netflix-shelf" aria-label={title}>
      <div className="netflix-shelf-header">
        <h2 className="netflix-shelf-title">
          <span aria-hidden="true">{icon}</span>
          <span>{title}</span>
        </h2>
        {viewAllHref && (
          <Link href={viewAllHref} className="netflix-shelf-explore">
            <span>Explore All</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="netflix-slider-wrap">
        <button
          type="button"
          onClick={() => scroll('left')}
          className="netflix-shelf-arrow left"
          aria-label={`Scroll ${title} left`}
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </button>

        <div className="netflix-slider-track" ref={sliderRef}>
          {items.map((item, index) => {
            const inList = isFavorite(item.id);
            const rawImg = isContinueWatching
              ? item.backdrop || item.poster || null
              : item.poster || item.backdrop || null;
            const posterSrc = getImageUrl(rawImg);
            const rank = index + 1;
            const isChannel = item.type === 'channel';

            const handleCardClick = (e: React.MouseEvent) => {
              if (isChannel && item.channelData) {
                e.preventDefault();
                if (onPlayChannel) onPlayChannel(item.channelData);
                else openChannel(item.channelData);
              }
            };

            const targetHref =
              item.type === 'series'
                ? `/series/${item.id}`
                : isChannel
                ? '/#live-directory'
                : `/movies/${item.id}`;

            const cardContent = (
              <article
                className={`netflix-card ${isContinueWatching ? 'is-landscape' : ''} ${
                  isChannel ? 'is-channel' : ''
                } ${isTop10 ? 'netflix-top10-card' : ''}`}
              >
                <Link
                  href={targetHref}
                  prefetch={!isChannel}
                  onClick={handleCardClick}
                  className="netflix-card-link"
                >
                  <div className="netflix-card-poster">
                    <img
                      src={posterSrc}
                      alt={item.title}
                      loading="lazy"
                      onError={(e) => {
                        if (e.currentTarget.src !== FALLBACK_POSTER) {
                          e.currentTarget.src = FALLBACK_POSTER;
                        }
                      }}
                    />

                    {isTop10 ? (
                      <div className="netflix-card-badge">TOP {rank}</div>
                    ) : isChannel ? (
                      <div className="netflix-card-badge live">LIVE</div>
                    ) : item.type === 'series' ? (
                      <div className="netflix-card-badge">SERIES</div>
                    ) : (
                      <div className="netflix-card-badge">HD</div>
                    )}

                    {isContinueWatching && item.progressPercent !== undefined && (
                      <div className="netflix-progress-bar" aria-hidden="true">
                        <div
                          className="netflix-progress-fill"
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>
                    )}

                    <div className="movie-card-overlay" aria-hidden="true">
                      <div className="movie-play-btn">
                        <Play size={18} fill="currentColor" style={{ marginLeft: '2px' }} />
                      </div>
                    </div>
                  </div>

                  <div className="netflix-card-info">
                    <h3 className="netflix-card-title" title={item.title}>
                      {item.title}
                    </h3>
                    <div className="netflix-card-meta">
                      <span>
                        {item.season && item.episode
                          ? `S${item.season} · E${item.episode}`
                          : item.year || (isChannel ? 'Live TV' : '')}
                      </span>
                      {item.rating ? (
                        <span className="netflix-card-rating">
                          <Star size={11} fill="currentColor" aria-hidden="true" />
                          <span>{formatRating(item.rating)}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </Link>

                {!isContinueWatching && (
                  <button
                    type="button"
                    onClick={(e) =>
                      toggleFavorite(
                        {
                          id: item.id,
                          type: item.type === 'history' ? 'movie' : item.type,
                          title: item.title,
                          poster: item.poster,
                          backdrop: item.backdrop,
                          rating: item.rating,
                          year: item.year,
                          streams: item.channelData?.streams,
                          country: item.channelData?.country,
                          category: item.categories?.[0],
                        },
                        e
                      )
                    }
                    className={`card-action-btn ${inList ? 'active' : ''}`}
                    aria-pressed={inList}
                    aria-label={inList ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
                  >
                    {inList ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
                  </button>
                )}

                {isContinueWatching && onRemoveHistory && (
                  <button
                    type="button"
                    onClick={(e) => onRemoveHistory(item.id, e)}
                    className="card-action-btn"
                    aria-label={`Remove ${item.title} from Continue Watching`}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </article>
            );

            if (isTop10) {
              return (
                <div key={item.id} className="netflix-top10-item">
                  <Top10RankSvg rank={rank} />
                  {cardContent}
                </div>
              );
            }

            return <React.Fragment key={item.id}>{cardContent}</React.Fragment>;
          })}
        </div>

        <button
          type="button"
          onClick={() => scroll('right')}
          className="netflix-shelf-arrow right"
          aria-label={`Scroll ${title} right`}
        >
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

export default NetflixRow;
