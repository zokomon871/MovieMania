'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Film, Layers, Sparkles, Star } from 'lucide-react';
import { useFavorites } from '@/hooks/useFavorites';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { favorites } = useFavorites();

  const navItems = [
    { href: '/', label: 'Home', icon: Home, active: pathname === '/' || pathname === '/browse' },
    { href: '/movies', label: 'Movies', icon: Film, active: pathname.startsWith('/movies') },
    { href: '/series', label: 'Series', icon: Layers, active: pathname.startsWith('/series') },
    { href: '/anime', label: 'Anime', icon: Sparkles, active: pathname.startsWith('/anime') },
    {
      href: '/favorites',
      label: 'My List',
      icon: Star,
      active: pathname.startsWith('/favorites'),
      badge: favorites.length,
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
