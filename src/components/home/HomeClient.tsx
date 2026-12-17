'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Flame, Trophy, Layers, Tv, History, Film, Sparkles, Calendar } from 'lucide-react';
import {
  NetflixBillboard,
  BillboardItem,
  SPORTS_BACKDROP,
} from '@/components/home/NetflixBillboard';
import { NetflixRow, RowMediaItem } from '@/components/home/NetflixRow';
import { FilterBar } from '@/components/channels/filters/FilterBar';
import { ChannelGrid } from '@/components/channels/ChannelGrid';
import { Pagination } from '@/components/common/Pagination';
import { useFavorites } from '@/hooks/useFavorites';
import { useWatchHistory } from '@/hooks/useWatchHistory';
import { useChannels } from '@/hooks/useChannels';
import { useCatalogRefresh } from '@/hooks/useCatalogRefresh';
import { useGlobalPlayer } from '@/context/PlayerContext';
import { IChannel, ICategory, ICountry, ITMDBMovie, ISeries, IChannelListResponse } from '@/lib/types';

interface HomeClientProps {
  trendingMovies: ITMDBMovie[];
  popularMovies: ITMDBMovie[];
  latestMovies: ITMDBMovie[];
  upcomingMovies?: ITMDBMovie[];
  trendingSeries: ISeries[];
  popularSeries: ISeries[];
  latestSeries: ISeries[];
  upcomingSeries?: ISeries[];
  sportsChannels: IChannel[];
  categories: ICategory[];
  countries: ICountry[];
  initialChannelsData: IChannelListResponse;
}

export function HomeClient({
  trendingMovies,
  popularMovies,
  latestMovies,
  upcomingMovies = [],
  trendingSeries,
  popularSeries,
  latestSeries,
  upcomingSeries = [],
  sportsChannels,
  categories,
  countries,
  initialChannelsData,
}: HomeClientProps) {
  const { hasUpdate, refreshNow, dismissUpdate } = useCatalogRefresh();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCountry, setSelectedCountry] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // Hydrate initial live channel filter params from URL cleanly after mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('cat');
    const cou = params.get('country');
    const q = params.get('q');
    const fav = params.get('fav');
    if (cat) setSelectedCategory(cat);
    if (cou) setSelectedCountry(cou.toUpperCase());
    if (q) setSearchQuery(q);
    if (fav === '1') setShowFavoritesOnly(true);
  }, []);

  // Keep live channel filters synced to shareable URL params without route reload
  useEffect(() => {
    const url = new URL(window.location.href);
    const syncParam = (k: string, val: string | null) => {
      if (val) url.searchParams.set(k, val);
      else url.searchParams.delete(k);
    };
    syncParam('cat', selectedCategory !== 'all' ? selectedCategory : null);
    syncParam('country', selectedCountry !== 'ALL' ? selectedCountry : null);
    syncParam('q', searchQuery.trim() ? searchQuery.trim() : null);
    syncParam('fav', showFavoritesOnly ? '1' : null);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }, [selectedCategory, selectedCountry, searchQuery, showFavoritesOnly]);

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

  const billboardSlides: BillboardItem[] = useMemo(() => {
    const slides: BillboardItem[] = [];
    const topMovie = latestMovies[0] || trendingMovies[0] || popularMovies[0];
    const topSeries = trendingSeries[0] || popularSeries[0];
    const topSports = sportsChannels[0];

    const movieArtwork = topMovie?.backdrop_path || topMovie?.poster_path;
    if (topMovie && movieArtwork) {
      slides.push({
        id: String(topMovie.id),
        type: 'movie',
        title: topMovie.title,
        overview: topMovie.overview,
        backdrop: movieArtwork,
        poster: topMovie.poster_path || undefined,
        rating: topMovie.vote_average,
        year: String(topMovie.release_date || '').substring(0, 4),
        category: topMovie.genres?.slice(0, 2).join(' · '),
      });
    }

    const seriesArtwork = topSeries?.backdrop || topSeries?.poster;
    if (topSeries && seriesArtwork) {
      slides.push({
        id: String(topSeries.id),
        type: 'series',
        title: topSeries.title,
        overview: topSeries.overview || '',
        backdrop: seriesArtwork,
        poster: topSeries.poster || undefined,
        rating: topSeries.rating,
        year: String(topSeries.year || '').substring(0, 4),
        category: topSeries.genres?.slice(0, 2).join(' · '),
      });
    }

    if (topSports && topSports.streams?.length) {
      slides.push({
        id: topSports.id,
        type: 'channel',
        title: topSports.name,
        overview: `Watch ${topSports.name} broadcasting live from ${topSports.country || 'around the world'}.`,
        backdrop: SPORTS_BACKDROP,
        poster: topSports.logo,
        category: topSports.categories?.[0] || 'Live Sports',
        channel: topSports,
      });
    }

    return slides;
  }, [latestMovies, trendingMovies, popularMovies, trendingSeries, popularSeries, sportsChannels]);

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

  const latestMovieItems: RowMediaItem[] = latestMovies.map((m) => ({
    id: String(m.id),
    type: 'movie',
    title: m.title,
    poster: m.poster_path,
    backdrop: m.backdrop_path,
    rating: m.vote_average,
    year: String(m.release_date || '').substring(0, 4),
  }));

  // Consolidated single Top 10 Popular list (eliminates duplicate Popular + Top 10 back-to-back rows)
  const top10Movies: RowMediaItem[] = popularMovies.slice(0, 10).map((m) => ({
    id: String(m.id),
    type: 'movie',
    title: m.title,
    poster: m.poster_path,
    backdrop: m.backdrop_path,
    rating: m.vote_average,
    year: String(m.release_date || '').substring(0, 4),
  }));

  const trendingSeriesItems: RowMediaItem[] = trendingSeries.map((s) => ({
    id: String(s.id),
    type: 'series',
    title: s.title,
    poster: s.poster,
    backdrop: s.backdrop,
    rating: s.rating,
    year: String(s.year || '').substring(0, 4),
  }));

  const latestSeriesItems: RowMediaItem[] = latestSeries.map((s) => ({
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

  const upcomingItems: RowMediaItem[] = useMemo(() => {
    const movies: RowMediaItem[] = upcomingMovies.map((m) => ({
      id: String(m.id),
      type: 'movie',
      title: m.title,
      poster: m.poster_path,
      backdrop: m.backdrop_path,
      rating: m.vote_average,
      year: String(m.release_date || '').substring(0, 4),
    }));
    const series: RowMediaItem[] = upcomingSeries.map((s) => ({
      id: String(s.id),
      type: 'series',
      title: s.title,
      poster: s.poster,
      backdrop: s.backdrop,
      rating: s.rating,
      year: String(s.year || '').substring(0, 4),
    }));
    const mixed: RowMediaItem[] = [];
    const maxLen = Math.max(movies.length, series.length);
    for (let i = 0; i < maxLen; i++) {
      if (movies[i]) mixed.push(movies[i]);
      if (series[i]) mixed.push(series[i]);
    }
    return mixed;
  }, [upcomingMovies, upcomingSeries]);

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
    <main id="main-content" tabIndex={-1} className="home-page">
      {isDefaultView && billboardSlides.length > 0 && (
        <NetflixBillboard
          slides={billboardSlides}
          onPlayChannel={(ch) => openChannel(ch, sportsChannels.length ? sportsChannels : channels)}
        />
      )}

      <div className="container home-directory">
        {isDefaultView && page === 1 && (
          <>
            <nav className="quick-jump-strip" aria-label="Quick category links">
              <Link href="/movies" className="quick-jump-chip">
                <Film size={16} aria-hidden="true" />
                <span>Movies</span>
              </Link>
              <Link href="/series" className="quick-jump-chip">
                <Layers size={16} aria-hidden="true" />
                <span>TV Shows</span>
              </Link>
              <Link href="/anime" className="quick-jump-chip">
                <Sparkles size={16} aria-hidden="true" />
                <span>Anime</span>
              </Link>
              <Link href="#live-directory" className="quick-jump-chip quick-jump-chip--live">
                <Tv size={16} aria-hidden="true" />
                <span>Live TV Directory</span>
              </Link>
            </nav>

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
                title="Trending Recent Movies"
                icon={<Flame size={20} color="var(--accent-text)" />}
                items={trendingRowItems}
                viewAllHref="/movies"
              />
            )}

            {latestMovieItems.length > 0 && (
              <NetflixRow title="Latest Movies" items={latestMovieItems} viewAllHref="/movies" />
            )}

            {top10Movies.length > 0 && (
              <NetflixRow
                title="Top 10 Popular Movies"
                icon={<Trophy size={20} color="var(--status-rating)" />}
                items={top10Movies}
                isTop10
                viewAllHref="/movies"
              />
            )}

            {trendingSeriesItems.length > 0 && (
              <NetflixRow
                title="Trending Recent TV Shows"
                icon={<Layers size={20} color="var(--accent-text)" />}
                items={trendingSeriesItems}
                viewAllHref="/series"
              />
            )}

            {latestSeriesItems.length > 0 && (
              <NetflixRow title="Latest TV Shows" items={latestSeriesItems} viewAllHref="/series" />
            )}

            {top10Series.length > 0 && (
              <NetflixRow
                title="Top 10 Popular TV Shows"
                icon={<Trophy size={20} color="var(--status-rating)" />}
                items={top10Series}
                isTop10
                viewAllHref="/series"
              />
            )}

            {upcomingItems.length > 0 && (
              <NetflixRow
                title="Upcoming Movies & TV Shows"
                icon={<Calendar size={20} color="var(--accent-text)" />}
                items={upcomingItems}
                viewAllHref="/movies"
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
          </>
        )}

        <section id="live-directory" className="live-directory-section" aria-label="India Live IPTV Channels">
          <div className="live-directory-header">
            <div>
              <p className="section-kicker">On air across India</p>
              <h2 className="live-directory-title">India Live TV directory</h2>
              <p className="live-directory-subtitle">
                Find an Indian channel by name or category.
              </p>
            </div>
          </div>

          <FilterBar
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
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
            onResetFilters={isDefaultView ? undefined : handleResetFilters}
          />

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
          />
        </section>
      </div>

      {hasUpdate && (
        <div className="catalog-update-toast" role="status" aria-live="polite">
          <span>New catalog updates ready</span>
          <div style={{ display: 'inline-flex', gap: '6px' }}>
            <button type="button" onClick={refreshNow} className="catalog-update-btn">
              Refresh
            </button>
            <button
              type="button"
              onClick={dismissUpdate}
              aria-label="Dismiss catalog update notice"
              className="modal-close-btn"
              style={{ width: '36px', height: '36px' }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
