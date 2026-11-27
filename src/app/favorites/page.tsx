'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Star, Play, Trash2, Film, Tv, Layers } from 'lucide-react';
import { useFavorites, IFavoriteItem } from '@/hooks/useFavorites';
import { useGlobalPlayer } from '@/context/PlayerContext';
import { IChannel } from '@/lib/types';
import { getImageUrl, formatRating, FALLBACK_POSTER } from '@/lib/mediaUtils';

export default function FavoritesPage() {
  const { favoriteItems, toggleFavorite, isLoaded } = useFavorites();
  const { openChannel } = useGlobalPlayer();
  const [activeTab, setActiveTab] = useState<'all' | 'movie' | 'series' | 'channel'>('all');
  const [hydratedChannels, setHydratedChannels] = useState<Record<string, IChannel>>({});
  const [channelError, setChannelError] = useState<string | null>(null);

  const movies = favoriteItems.filter((i) => i.type === 'movie');
  const series = favoriteItems.filter((i) => i.type === 'series');
  const channels = favoriteItems.filter((i) => i.type === 'channel');

  // Hydrate saved channel stream data from backend API so playback never depends on stale URLs
  useEffect(() => {
    const channelIds = favoriteItems.filter((i) => i.type === 'channel').map((i) => i.id);
    if (channelIds.length === 0) return;

    const controller = new AbortController();
    fetch(`/api/channels?favorites=${encodeURIComponent(channelIds.join(','))}&limit=100`, {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.channels) return;
        const map: Record<string, IChannel> = {};
        for (const ch of d.channels as IChannel[]) {
          map[ch.id] = ch;
        }
        setHydratedChannels(map);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [favoriteItems]);

  const displayedItems =
    activeTab === 'all'
      ? favoriteItems
      : activeTab === 'movie'
      ? movies
      : activeTab === 'series'
      ? series
      : channels;

  const handlePlayChannel = (item: IFavoriteItem) => {
    setChannelError(null);
    const liveChannel = hydratedChannels[item.id];
    const resolvedStreams = liveChannel?.streams?.length ? liveChannel.streams : item.streams || [];

    if (resolvedStreams.length === 0) {
      setChannelError(`No active broadcast stream found for "${item.title}".`);
    }

    const playlist: IChannel[] = channels
      .map((c) => hydratedChannels[c.id] || {
        id: c.id,
        name: c.title,
        country: c.country || 'Global',
        categories: [c.category || 'General'],
        is_nsfw: false,
        logo: c.poster || undefined,
        streams: c.streams || [],
      });

    openChannel(
      liveChannel || {
        id: item.id,
        name: item.title,
        country: item.country || 'Global',
        categories: [item.category || 'General'],
        is_nsfw: false,
        logo: item.poster || undefined,
        streams: resolvedStreams,
      },
      playlist
    );
  };

  return (
    <main id="main-content" tabIndex={-1} style={{ minHeight: '100vh', paddingBottom: '100px', paddingTop: '28px' }}>
      <div className="container">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '22px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Star size={24} color="var(--accent-text)" fill="var(--accent-text)" aria-hidden="true" />
              <h1 className="explorer-title">My List</h1>
            </div>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px', fontSize: '0.9rem' }}>
              Your saved movies, TV series, and bookmarked live television channels.
            </p>
          </div>

          <div className="explorer-count">
            <strong style={{ color: '#fff' }}>{favoriteItems.length}</strong> title
            {favoriteItems.length !== 1 ? 's' : ''} saved
          </div>
        </div>

        <div className="library-tabs-bar" role="tablist" aria-label="Filter saved titles">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
            className={`library-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
          >
            All ({favoriteItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'movie'}
            onClick={() => setActiveTab('movie')}
            className={`library-tab-btn ${activeTab === 'movie' ? 'active' : ''}`}
          >
            <Film size={15} aria-hidden="true" /> Movies ({movies.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'series'}
            onClick={() => setActiveTab('series')}
            className={`library-tab-btn ${activeTab === 'series' ? 'active' : ''}`}
          >
            <Layers size={15} aria-hidden="true" /> TV Shows ({series.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'channel'}
            onClick={() => setActiveTab('channel')}
            className={`library-tab-btn ${activeTab === 'channel' ? 'active' : ''}`}
          >
            <Tv size={15} aria-hidden="true" /> Live TV ({channels.length})
          </button>
        </div>

        {channelError && (
          <div className="server-toast-banner" role="alert" style={{ marginBottom: '18px' }}>
            {channelError}
          </div>
        )}

        {!isLoaded ? (
          <div className="media-poster-grid" aria-busy="true" aria-label="Loading My List">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-poster-card skeleton" style={{ flex: 'none' }} />
            ))}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="empty-state-card">
            <div className="empty-state-icon" aria-hidden="true">
              <Star size={32} />
            </div>
            <h2 className="empty-state-title">
              {activeTab === 'all' ? 'Your list is empty' : `No saved ${activeTab} items`}
            </h2>
            <p className="empty-state-desc">
              Explore trending movies, TV shows, or live channels and tap the + button to save what you want to watch.
            </p>
            <div className="error-actions">
              <Link href="/movies" className="error-btn-primary">
                Browse Movies
              </Link>
              <Link href="/series" className="error-btn-secondary">
                Browse TV Shows
              </Link>
              <Link href="/#live-directory" className="error-btn-secondary">
                Live TV Directory
              </Link>
            </div>
          </div>
        ) : (
          <div className="media-poster-grid">
            {displayedItems.map((item) => {
              const liveChannel = hydratedChannels[item.id];
              const poster = getImageUrl(
                liveChannel?.logo || item.poster || item.backdrop || null
              );
              const isChannel = item.type === 'channel';
              const targetHref = isChannel
                ? '/#live-directory'
                : item.type === 'movie'
                ? `/movies/${item.id}`
                : `/series/${item.id}`;

              return (
                <article
                  key={item.id}
                  className={`netflix-card is-grid ${isChannel ? 'is-channel' : ''}`}
                >
                  <Link
                    href={targetHref}
                    onClick={(e) => {
                      if (isChannel) {
                        e.preventDefault();
                        handlePlayChannel(item);
                      }
                    }}
                    className="netflix-card-link"
                  >
                    <div className="netflix-card-poster">
                      <img
                        src={poster}
                        alt={item.title}
                        loading="lazy"
                        onError={(e) => {
                          if (e.currentTarget.src !== FALLBACK_POSTER) {
                            e.currentTarget.src = FALLBACK_POSTER;
                          }
                        }}
                      />

                      <div className={`netflix-card-badge ${isChannel ? 'live' : ''}`}>
                        {isChannel ? 'LIVE' : item.type === 'series' ? 'SERIES' : 'MOVIE'}
                      </div>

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
                        <span>{item.year || (isChannel ? item.category || 'Live TV' : '')}</span>
                        {item.rating ? (
                          <span className="netflix-card-rating">
                            <Star size={11} fill="currentColor" aria-hidden="true" />
                            <span>{formatRating(item.rating)}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={(e) => toggleFavorite(item, e)}
                    className="card-action-btn"
                    aria-label={`Remove ${item.title} from My List`}
                  >
                    <Trash2 size={14} color="var(--accent-text)" aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
