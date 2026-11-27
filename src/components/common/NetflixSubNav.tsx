'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, LayoutGrid, Rows3, ArrowUpDown, X } from 'lucide-react';

interface Props {
  title: string;
  genres: string[];
  selectedGenre: string;
  onSelectGenre: (genre: string) => void;
  sortBy?: string;
  onSortChange?: (sort: string) => void;
  viewMode?: 'rows' | 'grid';
  onViewModeChange?: (mode: 'rows' | 'grid') => void;
  totalCount?: number;
}

export function NetflixSubNav({
  title,
  genres,
  selectedGenre,
  onSelectGenre,
  sortBy = 'rating',
  onSortChange,
  viewMode = 'rows',
  onViewModeChange,
  totalCount,
}: Props) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDropdownOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isDropdownOpen]);

  return (
    <div className="explorer-subnav">
      <div className="explorer-subnav-left">
        <h1 className="explorer-title">{title}</h1>

        <div className="explorer-genre-wrap" ref={dropdownRef}>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            className={`explorer-genre-btn ${selectedGenre !== 'All' ? 'active' : ''}`}
            aria-expanded={isDropdownOpen}
            aria-haspopup="listbox"
            aria-label={`Filter by genre: ${selectedGenre}`}
          >
            <span>{selectedGenre === 'All' ? 'Genres' : selectedGenre}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>

          {isDropdownOpen && (
            <div className="explorer-genre-popover" role="listbox" aria-label={`${title} genres`}>
              <button
                type="button"
                role="option"
                aria-selected={selectedGenre === 'All'}
                onClick={() => {
                  onSelectGenre('All');
                  setIsDropdownOpen(false);
                  triggerRef.current?.focus();
                }}
                className={`explorer-genre-option explorer-genre-option--full ${
                  selectedGenre === 'All' ? 'selected' : ''
                }`}
              >
                <span>All {title}</span>
                {selectedGenre === 'All' && <Check size={15} color="var(--accent-text)" aria-hidden="true" />}
              </button>

              {genres
                .filter((g) => g !== 'All')
                .map((g) => {
                  const isSelected = selectedGenre === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onSelectGenre(g);
                        setIsDropdownOpen(false);
                        triggerRef.current?.focus();
                      }}
                      className={`explorer-genre-option ${isSelected ? 'selected' : ''}`}
                    >
                      <span>{g}</span>
                      {isSelected && <Check size={14} color="var(--accent-text)" aria-hidden="true" />}
                    </button>
                  );
                })}
            </div>
          )}
        </div>

        {selectedGenre !== 'All' && (
          <button
            type="button"
            onClick={() => onSelectGenre('All')}
            className="explorer-reset-pill"
          >
            <span>Reset</span>
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="explorer-subnav-right">
        {totalCount !== undefined && (
          <span className="explorer-count">{totalCount.toLocaleString()} Titles</span>
        )}

        {onSortChange && (
          <div className="explorer-sort-box">
            <ArrowUpDown size={14} aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              aria-label="Sort titles"
              className="explorer-sort-select"
            >
              <option value="rating">Highest Rated</option>
              <option value="year">Newest Releases</option>
              <option value="title">Alphabetical (A-Z)</option>
            </select>
          </div>
        )}

        {onViewModeChange && selectedGenre === 'All' && (
          <div className="explorer-view-switch" role="group" aria-label="View layout">
            <button
              type="button"
              onClick={() => onViewModeChange('rows')}
              className={`explorer-view-btn ${viewMode === 'rows' ? 'active' : ''}`}
              aria-pressed={viewMode === 'rows'}
              aria-label="Row shelves view"
            >
              <Rows3 size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              className={`explorer-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
              aria-pressed={viewMode === 'grid'}
              aria-label="Poster grid view"
            >
              <LayoutGrid size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default NetflixSubNav;
