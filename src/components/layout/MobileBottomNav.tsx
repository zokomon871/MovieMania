'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Film, Layers, Tv, Star } from 'lucide-react';
import { useFavorites } from '@/hooks/useFavorites';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { favorites } = useFavorites();
  const [liveSectionActive, setLiveSectionActive] = useState(false);

  useEffect(() => {
    const syncHash = () => {
      setLiveSectionActive(pathname === '/' && window.location.hash === '#live-directory');
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [pathname]);

  const navItems = [
    {
      href: '/',
      label: 'Home',
      icon: Home,
      active: pathname === '/' && !liveSectionActive,
      onClick: () => setLiveSectionActive(false),
    },
    {
      href: '/movies',
      label: 'Movies',
      icon: Film,
      active: pathname.startsWith('/movies'),
      onClick: () => setLiveSectionActive(false),
    },
    {
      href: '/series',
      label: 'Series',
      icon: Layers,
      active: pathname.startsWith('/series'),
      onClick: () => setLiveSectionActive(false),
    },
    {
      href: '/#live-directory',
      label: 'Live TV',
      icon: Tv,
      active: liveSectionActive,
      onClick: () => setLiveSectionActive(true),
    },
    {
      href: '/favorites',
      label: 'My List',
      icon: Star,
      active: pathname.startsWith('/favorites'),
      badge: favorites.length,
      onClick: () => setLiveSectionActive(false),
    },
  ];

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      <div className="mobile-bottom-nav-inner">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={item.onClick}
              className={`mobile-nav-item ${item.active ? 'active' : ''}`}
              aria-current={item.active ? 'page' : undefined}
            >
              <span className="mobile-nav-icon-wrap">
                <Icon size={20} aria-hidden="true" />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="mobile-nav-badge" aria-hidden="true">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className="mobile-nav-label">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default MobileBottomNav;
