'use client';

import { useLibrary, IFavoriteItem } from '@/context/LibraryContext';

export type { IFavoriteItem };

export function useFavorites() {
  const { favorites, favoriteItems, isFavorite, toggleFavorite, isLoaded } = useLibrary();
  return {
    favorites,
    favoriteItems,
    isFavorite,
    toggleFavorite,
    isLoaded,
  };
}
