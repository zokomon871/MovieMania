import React from 'react';
import { unstable_cache } from 'next/cache';
import { getTrendingMovies, getPopularMovies, getLatestMovies, getUpcomingMovies } from '@/lib/tmdb';
import { getTrendingSeries, getPopularSeries, getLatestSeries, getUpcomingSeries } from '@/lib/seriesService';
import {
  fetchCategoriesService,
  fetchCountriesService,
  fetchChannelsService,
} from '@/lib/channelService';
import { HomeClient } from '@/components/home/HomeClient';
import { IChannelListResponse } from '@/lib/types';

export const revalidate = 180;

const EMPTY_CHANNELS: IChannelListResponse = {
  channels: [],
  total: 0,
  page: 1,
  limit: 36,
  totalPages: 1,
  hasMore: false,
};

const getCachedHomePayload = unstable_cache(
  async () => {
    const [
      trendingMoviesRes,
      popularMoviesRes,
      latestMoviesRes,
      upcomingMoviesRes,
      trendingSeriesRes,
      popularSeriesRes,
      latestSeriesRes,
      upcomingSeriesRes,
      categoriesRes,
      countriesRes,
      sportsRes,
      initialChannelsRes,
    ] = await Promise.allSettled([
      getTrendingMovies(),
      getPopularMovies(1),
      getLatestMovies(),
      getUpcomingMovies(12),
      getTrendingSeries(20),
      getPopularSeries(1, 20),
      getLatestSeries(20),
      getUpcomingSeries(12),
      fetchCategoriesService(),
      fetchCountriesService(),
      fetchChannelsService({ category: 'sports', limit: 15 }),
      fetchChannelsService({ page: 1, limit: 36 }),
    ]);

    return {
      trendingMovies: trendingMoviesRes.status === 'fulfilled' ? trendingMoviesRes.value : [],
      popularMovies: popularMoviesRes.status === 'fulfilled' ? popularMoviesRes.value : [],
      latestMovies: latestMoviesRes.status === 'fulfilled' ? latestMoviesRes.value : [],
      upcomingMovies: upcomingMoviesRes.status === 'fulfilled' ? upcomingMoviesRes.value : [],
      trendingSeries: trendingSeriesRes.status === 'fulfilled' ? trendingSeriesRes.value : [],
      popularSeries: popularSeriesRes.status === 'fulfilled' ? popularSeriesRes.value : [],
      latestSeries: latestSeriesRes.status === 'fulfilled' ? latestSeriesRes.value : [],
      upcomingSeries: upcomingSeriesRes.status === 'fulfilled' ? upcomingSeriesRes.value : [],
      categories: categoriesRes.status === 'fulfilled' ? categoriesRes.value : [],
      countries: countriesRes.status === 'fulfilled' ? countriesRes.value : [],
      sportsChannels: sportsRes.status === 'fulfilled' ? sportsRes.value.channels : [],
      initialChannelsData:
        initialChannelsRes.status === 'fulfilled' ? initialChannelsRes.value : EMPTY_CHANNELS,
    };
  },
  ['home-catalog-v3'],
  { revalidate: 180, tags: ['catalog', 'channels'] }
);

export default async function HomePage() {
  const payload = await getCachedHomePayload();

  return <HomeClient {...payload} />;
}
