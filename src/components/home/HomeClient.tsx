'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Flame, Trophy, Layers, Tv, History } from 'lucide-react';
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
  trendingSeries: ISeries[];
  popularSeries: ISeries[];
  latestSeries: ISeries[];
  sportsChannels: IChannel[];
  categories: ICategory[];
  countries: ICountry[];
  initialChannelsData: IChannelListResponse;
}

const browseCollections = [
  { href: '/movies', title: 'Movies', description: 'Stories made for the big screen', image: '/media/blade-runner-wide.jpg', number: '01' },
  { href: '/series', title: 'TV shows', description: 'Your next great binge', image: '/media/breaking-bad-wide.jpg', number: '02' },
  { href: '/anime', title: 'Anime', description: 'Worlds beyond imagination', image: '/media/spirited-away-wide.jpg', number: '03' },
];

export function HomeClient({
  trendingMovies,
  popularMovies,
  latestMovies,
  trendingSeries,
  popularSeries,
  latestSeries,
  sportsChannels,
  categories,
  countries,
  initialChannelsData,
}: HomeClientProps) {
  useCatalogRefresh();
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
    id: String(m.id), type: 'movie', title: m.title,
    poster: m.poster_path, backdrop: m.backdrop_path,
    rating: m.vote_average, year: String(m.release_date || '').substring(0, 4),
  }));

  const popularMovieItems: RowMediaItem[] = popularMovies.map((m) => ({
    id: String(m.id), type: 'movie', title: m.title,
    poster: m.poster_path, backdrop: m.backdrop_path,
    rating: m.vote_average, year: String(m.release_date || '').substring(0, 4),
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

  const trendingSeriesItems: RowMediaItem[] = trendingSeries.map((s) => ({
    id: String(s.id), type: 'series', title: s.title,
    poster: s.poster, backdrop: s.backdrop,
    rating: s.rating, year: String(s.year || '').substring(0, 4),
  }));

  const latestSeriesItems: RowMediaItem[] = latestSeries.map((s) => ({
    id: String(s.id), type: 'series', title: s.title,
    poster: s.poster, backdrop: s.backdrop,
    rating: s.rating, year: String(s.year || '').substring(0, 4),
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

            <section className="browse-collections" aria-labelledby="browse-heading">
              <div className="collection-heading">
                <div>
                  <p className="section-kicker">The good stuff starts here</p>
                  <h2 id="browse-heading" className="collection-title">What are you in the mood for?</h2>
                </div>
                <p>Pick a world. We&apos;ll bring the stories.</p>
              </div>
              <div className="collection-grid">
                {browseCollections.map((collection) => (
                  <Link key={collection.href} href={collection.href} className="collection-link">
                    <Image src={collection.image} fill alt="" sizes="(max-width: 600px) 92vw, (min-width: 1440px) 440px, 32vw" />
                    <span className="collection-number" aria-hidden="true">{collection.number}</span>
                    <span className="collection-content">
                      <span className="collection-name">{collection.title}<ArrowUpRight size={22} aria-hidden="true" /></span>
                      <span className="collection-description">{collection.description}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {popularMovieItems.length > 0 && (
              <NetflixRow title="Popular Movies" items={popularMovieItems} viewAllHref="/movies" />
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
              <NetflixRow title="Trending Recent TV Shows" items={trendingSeriesItems} viewAllHref="/series" />
            )}

            {latestSeriesItems.length > 0 && (
              <NetflixRow title="Latest TV Shows" items={latestSeriesItems} viewAllHref="/series" />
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
                title="Top 10 Popular TV Shows"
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
          </>
        )}

        <section id="live-directory" className="live-directory-section" aria-label="Global Live IPTV Channels">
          <div className="live-directory-header">
            <div>
              <p className="section-kicker">On air, around the world</p>
              <h2 className="live-directory-title">Live TV directory</h2>
              <p className="live-directory-subtitle">
                Find a channel by name, category, or country.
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
    </main>
  );
}
