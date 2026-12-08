'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { IChannel, IChannelListResponse } from '@/lib/types';
import { useDebounce } from './useDebounce';

interface UseChannelsProps {
  category: string;
  country: string;
  search: string;
  favoritesOnly: boolean;
  favorites: string[];
  initialData?: IChannelListResponse;
}

export function useChannels({
  category,
  country,
  search,
  favoritesOnly,
  favorites,
  initialData,
}: UseChannelsProps) {
  const [channels, setChannels] = useState<IChannel[]>(initialData?.channels || []);
  const [page, setPage] = useState(initialData?.page || 1);
  const [totalPages, setTotalPages] = useState(initialData?.totalPages || 1);
  const [total, setTotal] = useState(initialData?.total || 0);
  const [isLoading, setIsLoading] = useState(!initialData || initialData.channels.length === 0);
  const skipInitialFetchRef = useRef(Boolean(initialData && initialData.channels.length > 0));

  const debouncedSearch = useDebounce(search, 320);

  useEffect(() => {
    setPage(1);
  }, [category, country, debouncedSearch, favoritesOnly]);

  const fetchChannels = useCallback(
    async (signal?: AbortSignal) => {
      if (
        skipInitialFetchRef.current &&
        page === 1 &&
        category === 'all' &&
        country === 'ALL' &&
        !debouncedSearch &&
        !favoritesOnly
      ) {
        skipInitialFetchRef.current = false;
        return;
      }
      skipInitialFetchRef.current = false;

      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '36',
          category,
          country,
          search: debouncedSearch,
        });

        if (favoritesOnly) {
          if (favorites.length === 0) {
            setChannels([]);
            setTotal(0);
            setTotalPages(1);
            setIsLoading(false);
            return;
          }
          params.set('favorites', favorites.join(','));
        }

        const res = await fetch(`/api/channels?${params.toString()}`, { signal });
        if (!res.ok) throw new Error('Failed to fetch channels');
        const data: IChannelListResponse = await res.json();

        setChannels(data.channels || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        console.error('[useChannels] Fetch error:', err);
        setChannels([]);
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [page, category, country, debouncedSearch, favoritesOnly, favorites]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchChannels(controller.signal);
    return () => controller.abort();
  }, [fetchChannels]);

  return {
    channels,
    page,
    setPage,
    totalPages,
    total,
    isLoading,
    refetch: () => fetchChannels(),
  };
}
