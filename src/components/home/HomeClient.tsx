'use client';

import React, { useMemo, useState } from 'react';
import { Flame, Trophy, Layers, Tv, History } from 'lucide-react';
import {
  NetflixBillboard,
  BillboardItem,
  DEFAULT_BILLBOARD_SLIDES,
} from '@/components/home/NetflixBillboard';
import { NetflixRow, RowMediaItem } from '@/components/home/NetflixRow';
import { FilterBar } from '@/components/channels/filters/FilterBar';
import { ChannelGrid } from '@/components/channels/ChannelGrid';
import { Pagination } from '@/components/common/Pagination';
import { useFavorites } from '@/hooks/useFavorites';
import { useWatchHistory } from '@/hooks/useWatchHistory';
import { useChannels } from '@/hooks/useChannels';
import { useGlobalPlayer } from '@/context/PlayerContext';
import { IChannel, ICategory, ICountry, ITMDBMovie, ISeries, IChannelListResponse } from '@/lib/types';

interface HomeClientProps {
  trendingMovies: ITMDBMovie[];
  popularMovies: ITMDBMovie[];
  popularSeries: ISeries[];
  sportsChannels: IChannel[];
  categories: ICategory[];
  countries: ICountry[];
  initialChannelsData: IChannelListResponse;
}

export function HomeClient({
  trendingMovies,
  popularMovies,
  popularSeries,
  sportsChannels,
  categories,
  countries,
  initialChannelsData,
}: HomeClientProps) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCountry, setSelectedCountry] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const { favorites, toggleFavorite } = useFavorites();
  const { history, removeFromHistory } = useWatchHistory();
  const { activeChannel, offlineChannels, openChannel } = useGlobalPlayer();

  const { channels, page, setPage, totalPages, total, isLoading } = useChannels({
    category: selectedCategory,
    country: selectedCountry,
    search: searchQuery,
    favoritesOnly: showFavoritesOnly,
    favorites,
    initialData: initialChannelsData,
  });

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSelectedCountry('ALL');
    setSearchQuery('');
    setShowFavoritesOnly(false);
  };

  const isDefaultView =
    selectedCategory === 'all' &&
    selectedCountry === 'ALL' &&
    !searchQuery.trim() &&
    !showFavoritesOnly;

  // Build dynamic spotlight slides from live trending catalog, keeping crisp fallback defaults
  const billboardSlides: BillboardItem[] = useMemo(() => {
    const slides: BillboardItem[] = [];
    const topMovie = trendingMovies[0];
    const topSeries = popularSeries[0];
    const topSports = sportsChannels[0];

    if (topMovie && (topMovie.backdrop_path || topMovie.poster_path)) {
      slides.push({
        id: String(topMovie.id),
        type: 'movie',
        title: topMovie.title,
        overview: topMovie.overview || DEFAULT_BILLBOARD_SLIDES[0].overview,
        backdrop: topMovie.backdrop_path || topMovie.poster_path || DEFAULT_BILLBOARD_SLIDES[0].backdrop,
        poster: topMovie.poster_path || undefined,
        rating: topMovie.vote_average,
        year: String(topMovie.release_date || '').substring(0, 4),
        badge: '#1 TRENDING MOVIE',
        category: topMovie.genres?.slice(0, 2).join(' • ') || 'Featured Cinema',
        maturity: '16+',
      });
    }

    if (topSeries && (topSeries.backdrop || topSeries.poster)) {
      slides.push({
        id: String(topSeries.id),
        type: 'series',
        title: topSeries.title,
        overview: topSeries.overview || DEFAULT_BILLBOARD_SLIDES[1].overview,
        backdrop: topSeries.backdrop || topSeries.poster || DEFAULT_BILLBOARD_SLIDES[1].backdrop,
        poster: topSeries.poster || undefined,
        rating: topSeries.rating,
        year: String(topSeries.year || '').substring(0, 4),
        badge: 'TOP TV SERIES',
        category: topSeries.genres?.slice(0, 2).join(' • ') || 'Popular Series',
        maturity: 'TV-MA',
      });
    }

    if (topSports && topSports.streams?.length) {
      slides.push({
        id: topSports.id,
        type: 'channel',
        title: topSports.name,
        overview: `Watch ${topSports.name} broadcasting live from ${topSports.country || 'around the world'}.`,
        backdrop: DEFAULT_BILLBOARD_SLIDES[2].backdrop,
        poster: topSports.logo,
        rating: 9.0,
        year: 'LIVE',
        badge: 'FEATURED LIVE BROADCAST',
        category: topSports.categories?.[0] || 'Live Sports',
        streamUrl: topSports.streams[0].url,
        maturity: 'ALL',
      });
    }

    return slides.length > 0 ? slides : DEFAULT_BILLBOARD_SLIDES;
  }, [trendingMovies, popularSeries, sportsChannels]);

  const continueWatchingItems: RowMediaItem[] = history.map((h) => ({
    id: h.id,
    type: h.type,
    title: h.title,
    poster: h.poster,
    backdrop: h.backdrop,
    progressPercent: h.progressPercent,
    season: h.season,
    episode: h.episode,
  }));

  const trendingRowItems: RowMediaItem[] = trendingMovies.map((m) => ({
    id: String(m.id),
    type: 'movie',
    title: m.title,
    poster: m.poster_path,
    backdrop: m.backdrop_path,
    rating: m.vote_average,
    year: String(m.release_date || '').substring(0, 4),
  }));

  const top10Movies: RowMediaItem[] = popularMovies.slice(0, 10).map((m) => ({
    id: String(m.id),
    type: 'movie',
    title: m.title,
    poster: m.poster_path,
    backdrop: m.backdrop_path,
    rating: m.vote_average,
    year: String(m.release_date || '').substring(0, 4),
  }));

  const seriesRowItems: RowMediaItem[] = popularSeries.map((s) => ({
    id: String(s.id),
    type: 'series',
    title: s.title,
    poster: s.poster,
    backdrop: s.backdrop,
    rating: s.rating,
    year: String(s.year || '').substring(0, 4),
  }));

  const top10Series: RowMediaItem[] = popularSeries.slice(0, 10).map((s) => ({
    id: String(s.id),
    type: 'series',
    title: s.title,
    poster: s.poster,
    backdrop: s.backdrop,
    rating: s.rating,
    year: String(s.year || '').substring(0, 4),
  }));

  const sportsRowItems: RowMediaItem[] = sportsChannels.map((c) => ({
    id: c.id,
    type: 'channel',
    title: c.name,
    poster: c.logo,
    backdrop: c.logo,
    categories: c.categories,
    channelData: c,
  }));

  return (
    <main id="main-content" tabIndex={-1} style={{ minHeight: '100vh', paddingBottom: '80px' }}>
      {isDefaultView && (
        <NetflixBillboard
          slides={billboardSlides}
          onPlayChannel={(ch) => openChannel(ch, sportsChannels.length ? sportsChannels : channels)}
        />
      )}

      <div className="container" style={{ marginTop: isDefaultView ? '20px' : '28px' }}>
        {isDefaultView && page === 1 && (
          <div style={{ marginBottom: '36px' }}>
            {continueWatchingItems.length > 0 && (
              <NetflixRow
                title="Continue Watching"
                icon={<History size={20} color="var(--accent-text)" />}
                items={continueWatchingItems}
                isContinueWatching
                onRemoveHistory={removeFromHistory}
              />
            )}

            {trendingRowItems.length > 0 && (
              <NetflixRow
                title="Trending Now"
                icon={<Flame size={20} color="var(--accent-text)" />}
                items={trendingRowItems}
                viewAllHref="/movies"
              />
            )}

            {top10Movies.length > 0 && (
              <NetflixRow
                title="Top 10 Movies Today"
                icon={<Trophy size={20} color="var(--status-rating)" />}
                items={top10Movies}
                isTop10
                viewAllHref="/movies"
              />
            )}

            {seriesRowItems.length > 0 && (
              <NetflixRow
                title="Popular TV Shows"
                icon={<Layers size={20} color="var(--accent-text)" />}
                items={seriesRowItems}
                viewAllHref="/series"
              />
            )}

            {top10Series.length > 0 && (
              <NetflixRow
                title="Top 10 TV Shows Today"
                icon={<Trophy size={20} color="var(--status-rating)" />}
                items={top10Series}
                isTop10
                viewAllHref="/series"
              />
            )}

            {sportsRowItems.length > 0 && (
              <NetflixRow
                title="Live Sports Broadcasts"
                icon={<Tv size={20} color="var(--accent-text)" />}
                items={sportsRowItems}
                viewAllHref="/#live-directory"
                onPlayChannel={(ch) => openChannel(ch, sportsChannels)}
              />
            )}
          </div>
        )}

        <section id="live-directory" className="live-directory-section" aria-label="Global Live IPTV Channels">
          <div className="live-directory-header">
            <div>
              <h2 className="live-directory-title">
                <Tv size={22} color="var(--accent-text)" aria-hidden="true" />
                <span>Global Live IPTV Channels</span>
              </h2>
              <p className="live-directory-subtitle">
                Free live broadcasts from around the world. Search or filter by category and country.
              </p>
            </div>
          </div>

          <FilterBar
            categories={categories}
            countries={countries}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            selectedCountry={selectedCountry}
            onSelectCountry={setSelectedCountry}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            showFavoritesOnly={showFavoritesOnly}
            onToggleFavoritesOnly={() => setShowFavoritesOnly((prev) => !prev)}
            onResetFilters={handleResetFilters}
            totalChannels={total}
          />

          <ChannelGrid
            channels={channels}
            isLoading={isLoading}
            selectedChannelId={activeChannel?.id}
            favorites={favorites}
            offlineChannels={offlineChannels}
            onSelectChannel={(ch) => openChannel(ch, channels)}
            onToggleFavorite={toggleFavorite}
            onResetFilters={handleResetFilters}
          />

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
          />
        </section>
      </div>
    </main>
  );
}
