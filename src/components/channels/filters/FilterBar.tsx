'use client';

import React from 'react';
import { ICategory, ICountry } from '@/lib/types';
import { CategoryPills } from './CategoryPills';
import { CountryDropdown } from './CountryDropdown';
import { Search, Star, X } from 'lucide-react';

interface FilterBarProps {
  categories: ICategory[];
  countries: ICountry[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  selectedCountry: string;
  onSelectCountry: (code: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  showFavoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  onResetFilters: () => void;
  totalChannels: number;
}

export function FilterBar({
  categories,
  countries,
  selectedCategory,
  onSelectCategory,
  selectedCountry,
  onSelectCountry,
  searchQuery,
  onSearchChange,
  showFavoritesOnly,
  onToggleFavoritesOnly,
  onResetFilters,
  totalChannels,
}: FilterBarProps) {
  const hasActiveFilter =
    selectedCategory !== 'all' ||
    selectedCountry !== 'ALL' ||
    searchQuery.trim().length > 0 ||
    showFavoritesOnly;

  return (
    <div className="filter-bar-container">
      <CategoryPills
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        totalChannels={totalChannels}
      />

      <div className="filter-controls-row">
        <div className="filter-controls-left">
          <div className="filter-inline-search">
            <Search size={15} className="filter-inline-search-icon" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter live channels..."
              aria-label="Filter live channels by name"
              className="filter-inline-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="filter-inline-clear"
                aria-label="Clear channel search"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>

          <CountryDropdown
            countries={countries}
            selectedCountry={selectedCountry}
            onSelectCountry={onSelectCountry}
            totalChannels={totalChannels}
          />

          <button
            type="button"
            onClick={onToggleFavoritesOnly}
            className={`filter-toggle-chip ${showFavoritesOnly ? 'active' : ''}`}
            aria-pressed={showFavoritesOnly}
          >
            <Star
              size={14}
              fill={showFavoritesOnly ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span>Bookmarked</span>
          </button>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="filter-reset-btn"
            >
              <X size={14} aria-hidden="true" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        <div className="filter-total-count">
          Showing <strong style={{ color: '#fff' }}>{totalChannels.toLocaleString()}</strong> Channels
        </div>
      </div>
    </div>
  );
}

export default FilterBar;
