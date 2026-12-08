'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Globe, ChevronDown, Search, Check } from 'lucide-react';
import { ICountry } from '@/lib/types';
import { useRovingKeyboard } from '@/hooks/useRovingKeyboard';

interface CountryDropdownProps {
  countries: ICountry[];
  selectedCountry: string;
  onSelectCountry: (code: string) => void;
  totalChannels: number;
}

export function CountryDropdown({
  countries,
  selectedCountry,
  onSelectCountry,
  totalChannels,
}: CountryDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const { handleKeyDown: handleListKeys } = useRovingKeyboard<HTMLDivElement>(
    listRef,
    '[role="option"]'
  );

  useEffect(() => {
    if (!isOpen) return;
    requestAnimationFrame(() => searchRef.current?.focus());

    const handleMouse = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleMouse);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleMouse);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const fullList = [
    { code: 'ALL', name: 'All Countries (Global)', flag: '🌐', count: totalChannels },
    ...countries.map((c) => ({ code: c.code, name: c.name, flag: c.flag || '🏳️', count: c.count || 0 })),
  ];

  const filtered = fullList.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase())
  );

  const active = fullList.find((c) => c.code === selectedCountry) || fullList[0];

  return (
    <div className="country-filter-dropdown" ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        className="country-dropdown-trigger"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`Filter by country: ${active.name}`}
      >
        <Globe size={16} color="var(--accent-text)" aria-hidden="true" />
        <span>
          {active.flag} {active.name}
        </span>
        <ChevronDown size={14} color="var(--text-muted)" aria-hidden="true" />
      </button>

      {isOpen && (
        <div className="country-dropdown-menu">
          <div className="country-search-wrap">
            <Search size={14} className="country-search-icon" aria-hidden="true" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  listRef.current?.querySelector<HTMLElement>('[role="option"]')?.focus();
                }
              }}
              placeholder="Search countries..."
              aria-label="Search countries"
              className="country-search-input"
            />
          </div>

          <div
            ref={listRef}
            role="listbox"
            aria-label="Select country"
            onKeyDown={handleListKeys}
            style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}
          >
            {filtered.map((c) => {
              const isSelected = c.code === selectedCountry;
              return (
                <button
                  key={c.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectCountry(c.code);
                    setIsOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`country-option-btn ${isSelected ? 'selected' : ''}`}
                >
                  <span>
                    {c.flag} {c.name}
                  </span>
                  {isSelected && <Check size={14} color="var(--accent-text)" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
