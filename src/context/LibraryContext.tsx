'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { IStream } from '@/lib/types';

export interface IFavoriteItem {
  id: string;
  type: 'movie' | 'series' | 'channel';
  title: string;
  poster?: string | null;
  backdrop?: string | null;
  rating?: number;
  year?: string;
  category?: string;
  country?: string;
  streams?: IStream[];
  addedAt?: number;
}

export interface IWatchHistoryItem {
  id: string;
  type: 'movie' | 'series';
  title: string;
  poster?: string | null;
  backdrop?: string | null;
  progressPercent: number;
  season?: number;
  episode?: number;
  episodeTitle?: string;
  updatedAt: number;
}

const FAV_KEY_V2 = 'moviemania_favorites_v2';
const FAV_KEY_LEGACY = 'moviemania_favorites';
const HISTORY_KEY = 'moviemania_watch_history_v2';

interface LibraryContextValue {
  favorites: string[];
  favoriteItems: IFavoriteItem[];
  isFavorite: (id: string | number | undefined) => boolean;
  toggleFavorite: (itemOrId: string | IFavoriteItem, e?: React.MouseEvent) => void;
  history: IWatchHistoryItem[];
  updateHistory: (item: Omit<IWatchHistoryItem, 'updatedAt'>) => void;
  removeFromHistory: (id: string, e?: React.MouseEvent) => void;
  clearHistory: () => void;
  isLoaded: boolean;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

function readFavoritesFromStorage(): IFavoriteItem[] {
  try {
    const v2Raw = localStorage.getItem(FAV_KEY_V2);
    if (v2Raw) {
      const parsed = JSON.parse(v2Raw);
      if (Array.isArray(parsed)) return parsed;
    }
    const legacyRaw = localStorage.getItem(FAV_KEY_LEGACY);
    if (legacyRaw) {
      const ids = JSON.parse(legacyRaw);
      if (Array.isArray(ids)) {
        const migrated: IFavoriteItem[] = ids.map((id: string) => ({
          id: String(id),
          type: String(id).startsWith('tt') ? 'movie' : 'channel',
          title: String(id),
          addedAt: Date.now(),
        }));
        localStorage.setItem(FAV_KEY_V2, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function readHistoryFromStorage(): IWatchHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [favoriteItems, setFavoriteItems] = useState<IFavoriteItem[]>([]);
  const [history, setHistory] = useState<IWatchHistoryItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setFavoriteItems(readFavoritesFromStorage());
    setHistory(readHistoryFromStorage());
    setIsLoaded(true);

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === FAV_KEY_V2 || ev.key === FAV_KEY_LEGACY) {
        setFavoriteItems(readFavoritesFromStorage());
      } else if (ev.key === HISTORY_KEY) {
        setHistory(readHistoryFromStorage());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const favorites = useMemo(() => favoriteItems.map((i) => String(i.id)), [favoriteItems]);

  const toggleFavorite = useCallback((itemOrId: string | IFavoriteItem, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }

    const id = typeof itemOrId === 'string' ? itemOrId : String(itemOrId.id);

    setFavoriteItems((prev) => {
      const exists = prev.some((i) => String(i.id) === id);
      let next: IFavoriteItem[];
      if (exists) {
        next = prev.filter((i) => String(i.id) !== id);
      } else {
        const newItem: IFavoriteItem =
          typeof itemOrId === 'string'
            ? { id, type: id.startsWith('tt') ? 'movie' : 'channel', title: id, addedAt: Date.now() }
            : { ...itemOrId, id, addedAt: Date.now() };
        next = [newItem, ...prev];
      }

      try {
        localStorage.setItem(FAV_KEY_V2, JSON.stringify(next));
        localStorage.setItem(FAV_KEY_LEGACY, JSON.stringify(next.map((i) => String(i.id))));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const isFavorite = useCallback(
    (id: string | number | undefined) => {
      if (!id) return false;
      return favorites.includes(String(id));
    },
    [favorites]
  );

  const updateHistory = useCallback((item: Omit<IWatchHistoryItem, 'updatedAt'>) => {
    setHistory((prev) => {
      const existing = prev.find((h) => h.id === item.id);
      const nextProgress =
        existing && existing.season === item.season && existing.episode === item.episode
          ? Math.max(existing.progressPercent, item.progressPercent)
          : item.progressPercent;

      const filtered = prev.filter((h) => h.id !== item.id);
      const updated: IWatchHistoryItem = {
        ...item,
        progressPercent: Math.min(100, Math.max(1, Math.round(nextProgress))),
        updatedAt: Date.now(),
      };
      const next = [updated, ...filtered].slice(0, 20);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const removeFromHistory = useCallback((id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setHistory((prev) => {
      const next = prev.filter((h) => h.id !== id);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      favorites,
      favoriteItems,
      isFavorite,
      toggleFavorite,
      history,
      updateHistory,
      removeFromHistory,
      clearHistory,
      isLoaded,
    }),
    [favorites, favoriteItems, isFavorite, toggleFavorite, history, updateHistory, removeFromHistory, clearHistory, isLoaded]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error('useLibrary must be used within LibraryProvider');
  }
  return ctx;
}
