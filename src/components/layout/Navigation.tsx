'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Play,
  Search,
  Star,
  Keyboard,
  ChevronDown,
  Tv,
  Sparkles,
  Film,
  Layers,
} from 'lucide-react';
import { ShortcutsModal } from './ShortcutsModal';
import { GlobalSearchModal } from '@/components/common/GlobalSearchModal';
import { useFavorites } from '@/hooks/useFavorites';
import { useGlobalPlayer } from '@/context/PlayerContext';
import { ThemePicker } from './ThemePicker';

export function Navigation() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);

  const { favorites } = useFavorites();
  const { openChannel } = useGlobalPlayer();

  const isMovies = pathname.startsWith('/movies');
  const isSeries = pathname.startsWith('/series');
  const isAnime = pathname.startsWith('/anime');
  const isFavorites = pathname.startsWith('/favorites');
  const isHome = pathname === '/' || pathname === '/browse';

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global search shortcuts: Ctrl/Cmd + K or /
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearchModal((prev) => !prev);
      } else if (e.key === '/' && !isEditable && !showSearchModal && !showShortcuts) {
        e.preventDefault();
        setShowSearchModal(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSearchModal, showShortcuts]);

  // Close profile menu on outside click or Escape
  useEffect(() => {
    if (!showProfileMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowProfileMenu(false);
        profileButtonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showProfileMenu]);

  return (
    <>
      <header className={`global-nav ${isScrolled ? 'scrolled' : ''}`}>
        <div className="container global-nav-container">
          <div className="global-nav-left">
            <Link href="/" className="brand-logo-link" aria-label="MovieMania Home">
              <span className="brand-mark" aria-hidden="true">
                <Play size={16} fill="currentColor" style={{ marginLeft: '2px' }} />
              </span>
              <span className="brand-wordmark">
                MOVIE<span className="brand-wordmark-accent">MANIA</span>
              </span>
            </Link>

            <nav className="global-nav-tabs" aria-label="Primary navigation">
              <Link
                href="/"
                prefetch
                className={`global-nav-tab ${isHome ? 'active' : ''}`}
                aria-current={isHome ? 'page' : undefined}
              >
                Home
              </Link>
              <Link
                href="/movies"
                prefetch
                className={`global-nav-tab ${isMovies ? 'active' : ''}`}
                aria-current={isMovies ? 'page' : undefined}
              >
                Movies
              </Link>
              <Link
                href="/series"
                prefetch
                className={`global-nav-tab ${isSeries ? 'active' : ''}`}
                aria-current={isSeries ? 'page' : undefined}
              >
                TV Shows
              </Link>
              <Link
                href="/anime"
                prefetch
                className={`global-nav-tab ${isAnime ? 'active' : ''}`}
                aria-current={isAnime ? 'page' : undefined}
              >
                Anime
              </Link>
              <Link href="/#live-directory" className="global-nav-tab">
                Live TV
              </Link>
              <Link
                href="/favorites"
                prefetch
                className={`global-nav-tab ${isFavorites ? 'active' : ''}`}
                aria-current={isFavorites ? 'page' : undefined}
              >
                <span>My List</span>
                {favorites.length > 0 && (
                  <span className="nav-count-badge" aria-label={`${favorites.length} saved items`}>
                    {favorites.length}
                  </span>
                )}
              </Link>
            </nav>
          </div>

          <div className="global-nav-right">
            {/* Mobile quick jump to Live TV */}
            <Link href="/#live-directory" className="nav-mobile-live-pill" aria-label="Jump to Live TV directory">
              <span className="nav-mobile-live-dot" aria-hidden="true" />
              <Tv className="nav-mobile-live-icon" size={19} aria-hidden="true" />
              <span>Live TV</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowSearchModal(true)}
              className="nav-search-btn"
              aria-label="Search movies, TV shows, and live channels"
            >
              <Search size={16} aria-hidden="true" />
              <span className="nav-search-label">Search...</span>
              <kbd className="nav-search-kbd">Ctrl K</kbd>
            </button>

            <Link
              href="/favorites"
              className="nav-icon-action nav-bookmarks-desktop"
              aria-label={`My List (${favorites.length} saved)`}
            >
              <Star
                size={18}
                fill={favorites.length > 0 ? 'var(--accent)' : 'none'}
                color={favorites.length > 0 ? 'var(--accent-text)' : 'currentColor'}
                aria-hidden="true"
              />
            </Link>

            <button
              type="button"
              onClick={() => setShowShortcuts(true)}
              className="nav-icon-action nav-shortcuts-desktop"
              aria-label="Keyboard shortcuts"
            >
              <Keyboard size={18} aria-hidden="true" />
            </button>

            <ThemePicker />

            <div className="profile-menu-wrap" ref={profileMenuRef}>
              <button
                ref={profileButtonRef}
                type="button"
                className="profile-avatar-btn"
                onClick={() => setShowProfileMenu((prev) => !prev)}
                aria-expanded={showProfileMenu}
                aria-haspopup="menu"
                aria-label="Account and quick menu"
              >
                <span className="profile-monogram" aria-hidden="true">M</span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>

              {showProfileMenu && (
                <div className="profile-dropdown" role="menu">
                  <Link
                    href="/favorites"
                    role="menuitem"
                    className="profile-dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <span className="profile-dropdown-item-left">
                      <Star size={16} color="var(--accent-text)" aria-hidden="true" />
                      <span>My List</span>
                    </span>
                    <span className="nav-count-badge">{favorites.length}</span>
                  </Link>

                  <Link
                    href="/movies"
                    role="menuitem"
                    className="profile-dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <span className="profile-dropdown-item-left">
                      <Film size={16} aria-hidden="true" />
                      <span>Browse Movies</span>
                    </span>
                  </Link>

                  <Link
                    href="/series"
                    role="menuitem"
                    className="profile-dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <span className="profile-dropdown-item-left">
                      <Layers size={16} aria-hidden="true" />
                      <span>TV Shows</span>
                    </span>
                  </Link>

                  <Link
                    href="/anime"
                    role="menuitem"
                    className="profile-dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <span className="profile-dropdown-item-left">
                      <Sparkles size={16} aria-hidden="true" />
                      <span>Anime</span>
                    </span>
                  </Link>

                  <Link
                    href="/#live-directory"
                    role="menuitem"
                    className="profile-dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <span className="profile-dropdown-item-left">
                      <Tv size={16} aria-hidden="true" />
                      <span>Live TV Directory</span>
                    </span>
                  </Link>

                  <button
                    type="button"
                    role="menuitem"
                    className="profile-dropdown-item"
                    onClick={() => {
                      setShowProfileMenu(false);
                      setShowShortcuts(true);
                    }}
                  >
                    <span className="profile-dropdown-item-left">
                      <Keyboard size={16} aria-hidden="true" />
                      <span>Keyboard Shortcuts</span>
                    </span>
                  </button>

                  <div className="profile-dropdown-divider" />
                  <div className="profile-dropdown-meta">MovieMania v2.1 • HD Cinema &amp; Live TV</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <ShortcutsModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />
      <GlobalSearchModal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        onPlayChannel={(ch) => openChannel(ch)}
      />
    </>
  );
}

export default Navigation;
