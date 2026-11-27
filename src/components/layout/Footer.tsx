import React from 'react';
import Link from 'next/link';
import { Heart, Play } from 'lucide-react';
import { FooterCounter } from './FooterCounter';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-grid">
        <div className="site-footer-brand">
          <div className="brand-logo-link">
            <span className="brand-mark" style={{ width: '28px', height: '28px' }} aria-hidden="true">
              <Play size={13} fill="currentColor" style={{ marginLeft: '1px' }} />
            </span>
            <span className="brand-wordmark" style={{ fontSize: '1.35rem' }}>
              MOVIE<span className="brand-wordmark-accent">MANIA</span>
            </span>
          </div>
          <p className="site-footer-tagline">
            Free live IPTV streams, cinema movies, series &amp; anime in one place.
          </p>
        </div>

        <FooterCounter />

        <nav className="site-footer-links" aria-label="Footer navigation">
          <Link href="/" className="site-footer-link">Home</Link>
          <Link href="/movies" className="site-footer-link">Movies</Link>
          <Link href="/series" className="site-footer-link">TV Shows</Link>
          <Link href="/anime" className="site-footer-link">Anime</Link>
          <Link href="/#live-directory" className="site-footer-link">Live TV</Link>
          <Link href="/favorites" className="site-footer-link">My List</Link>
        </nav>

        <div className="site-footer-meta">
          Crafted with <Heart size={14} color="var(--accent)" fill="var(--accent)" aria-hidden="true" /> Next.js
        </div>
      </div>
    </footer>
  );
}

export default Footer;
