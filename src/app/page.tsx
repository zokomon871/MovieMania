import React from 'react';
import { unstable_cache } from 'next/cache';
import { getTrendingMovies, getPopularMovies, getLatestMovies } from '@/lib/tmdb';
import { getTrendingSeries, getPopularSeries, getLatestSeries } from '@/lib/seriesService';
import {
  fetchCategoriesService,
  fetchCountriesService,
  fetchChannelsService,
} from '@/lib/channelService';
import { HomeClient } from '@/components/home/HomeClient';
import { IChannelListResponse } from '@/lib/types';

export const revalidate = 300;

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
      trendingSeriesRes,
      popularSeriesRes,
      latestSeriesRes,
      categoriesRes,
      countriesRes,
      sportsRes,
      initialChannelsRes,
    ] = await Promise.allSettled([
      getTrendingMovies(),
      getPopularMovies(1),
      getLatestMovies(),
      getTrendingSeries(20),
      getPopularSeries(1, 20),
      getLatestSeries(20),
      fetchCategoriesService(),
      fetchCountriesService(),
      fetchChannelsService({ category: 'sports', limit: 15 }),
      fetchChannelsService({ page: 1, limit: 36 }),
    ]);

    return {
      trendingMovies: trendingMoviesRes.status === 'fulfilled' ? trendingMoviesRes.value : [],
      popularMovies: popularMoviesRes.status === 'fulfilled' ? popularMoviesRes.value : [],
      latestMovies: latestMoviesRes.status === 'fulfilled' ? latestMoviesRes.value : [],
      trendingSeries: trendingSeriesRes.status === 'fulfilled' ? trendingSeriesRes.value : [],
      popularSeries: popularSeriesRes.status === 'fulfilled' ? popularSeriesRes.value : [],
      latestSeries: latestSeriesRes.status === 'fulfilled' ? latestSeriesRes.value : [],
      categories: categoriesRes.status === 'fulfilled' ? categoriesRes.value : [],
      countries: countriesRes.status === 'fulfilled' ? countriesRes.value : [],
      sportsChannels: sportsRes.status === 'fulfilled' ? sportsRes.value.channels : [],
      initialChannelsData:
        initialChannelsRes.status === 'fulfilled' ? initialChannelsRes.value : EMPTY_CHANNELS,
    };
  },
  ['home-catalog-v2'],
  { revalidate: 300, tags: ['catalog', 'channels'] }
);

export default async function HomePage() {
  const payload = await getCachedHomePayload();

  return <HomeClient {...payload} />;
}
