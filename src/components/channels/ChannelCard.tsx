'use client';

import React, { useState } from 'react';
import { Tv, Star, Play } from 'lucide-react';
import { IChannel } from '@/lib/types';
import { StatusBadge } from '@/components/common/StatusBadge';
import { IFavoriteItem } from '@/hooks/useFavorites';

interface ChannelCardProps {
  channel: IChannel;
  isSelected?: boolean;
  isFavorite?: boolean;
  isOffline?: boolean;
  onSelect: (channel: IChannel) => void;
  onToggleFavorite: (item: IFavoriteItem, e: React.MouseEvent) => void;
}

export function ChannelCard({
  channel,
  isSelected = false,
  isFavorite = false,
  isOffline = false,
  onSelect,
  onToggleFavorite,
}: ChannelCardProps) {
  const [imgError, setImgError] = useState(false);
  const streamCount = channel.streams?.length || 0;
  const effectiveIsOffline =
    isOffline || streamCount === 0 || channel.streams?.every((s) => s.status === 'offline');
  const bestQuality = effectiveIsOffline
    ? undefined
    : channel.streams?.find((s) => s.quality)?.quality || (streamCount > 0 ? 'HD' : undefined);
  const primaryCategory = channel.categories?.[0] || 'General';

  return (
    <article
      className={`channel-card ${isSelected ? 'playing' : ''} ${effectiveIsOffline ? 'offline' : ''}`}
    >
      <button
        type="button"
        className="channel-card-main-btn"
        onClick={() => onSelect(channel)}
        aria-label={`Watch ${channel.name} live`}
      >
        <div className="channel-card-top">
          <div className="card-logo-container">
            {channel.logo && !imgError ? (
              <img
                src={channel.logo}
                alt=""
                className="card-logo-img"
                loading="lazy"
                onError={() => setImgError(true)}
              />
            ) : (
              <Tv size={22} aria-hidden="true" />
            )}
          </div>

          <span className="channel-play-pill" aria-hidden="true">
            <Play size={11} fill="currentColor" />
            <span>{isSelected ? 'Playing' : 'Watch'}</span>
          </span>
        </div>

        <div>
          <h3 className="card-title" title={channel.name}>
            {channel.name}
          </h3>
          <div className="card-meta">
            {channel.country && <span>{channel.country}</span>}
            {channel.network && <span>• {channel.network}</span>}
            {channel.languages?.[0] && <span>• {channel.languages[0].toUpperCase()}</span>}
          </div>
        </div>

        <div className="card-bottom">
          <StatusBadge
            isOffline={effectiveIsOffline}
            isVerified={channel.is_verified ?? true}
            quality={bestQuality}
          />
          <span className="badge badge-category">{primaryCategory}</span>
        </div>
      </button>

      <button
        type="button"
        onClick={(e) =>
          onToggleFavorite(
            {
              id: channel.id,
              type: 'channel',
              title: channel.name,
              poster: channel.logo,
              category: primaryCategory,
              country: channel.country,
              streams: channel.streams,
            },
            e
          )
        }
        className={`card-favorite-btn ${isFavorite ? 'active' : ''}`}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? `Remove ${channel.name} from bookmarks` : `Bookmark ${channel.name}`}
      >
        <Star
          size={15}
          fill={isFavorite ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      </button>
    </article>
  );
}

export default ChannelCard;
