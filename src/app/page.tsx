import React from 'react';
import { getTrendingMovies, getPopularMovies } from '@/lib/tmdb';
import { getTrendingSeries } from '@/lib/seriesService';
import {
  fetchCategoriesService,
  fetchCountriesService,
  fetchChannelsService,
} from '@/lib/channelService';
import { HomeClient } from '@/components/home/HomeClient';
import { IChannelListResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

const EMPTY_CHANNELS: IChannelListResponse = {
  channels: [],
  total: 0,
  page: 1,
  limit: 36,
  totalPages: 1,
  hasMore: false,
};

export default async function HomePage() {
  const [
    trendingMoviesRes,
    popularMoviesRes,
    popularSeriesRes,
    categoriesRes,
    countriesRes,
    sportsRes,
    initialChannelsRes,
  ] = await Promise.allSettled([
    getTrendingMovies(),
    getPopularMovies(1),
    getTrendingSeries(20),
    fetchCategoriesService(),
    fetchCountriesService(),
    fetchChannelsService({ category: 'sports', limit: 15 }),
    fetchChannelsService({ page: 1, limit: 36 }),
  ]);

  return (
    <HomeClient
      trendingMovies={trendingMoviesRes.status === 'fulfilled' ? trendingMoviesRes.value : []}
      popularMovies={popularMoviesRes.status === 'fulfilled' ? popularMoviesRes.value : []}
      popularSeries={popularSeriesRes.status === 'fulfilled' ? popularSeriesRes.value : []}
      categories={categoriesRes.status === 'fulfilled' ? categoriesRes.value : []}
      countries={countriesRes.status === 'fulfilled' ? countriesRes.value : []}
      sportsChannels={sportsRes.status === 'fulfilled' ? sportsRes.value.channels : []}
      initialChannelsData={
        initialChannelsRes.status === 'fulfilled' ? initialChannelsRes.value : EMPTY_CHANNELS
      }
    />
  );
}
