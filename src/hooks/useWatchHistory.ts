'use client';

import { useLibrary, IWatchHistoryItem } from '@/context/LibraryContext';

export type { IWatchHistoryItem };

export function useWatchHistory() {
  const { history, updateHistory, removeFromHistory, clearHistory, isLoaded } = useLibrary();
  return {
    history,
    updateHistory,
    removeFromHistory,
    clearHistory,
    isLoaded,
  };
}
