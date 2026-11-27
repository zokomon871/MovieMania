import type { Metadata, Viewport } from 'next';
import '@/styles/globals.css';
import { LibraryProvider } from '@/context/LibraryContext';
import { PlayerProvider } from '@/context/PlayerContext';
import { Navigation } from '@/components/layout/Navigation';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'MovieMania — Stream Movies, TV Shows & Live TV',
  description: 'Watch movies, TV series, anime, and global live television broadcasts in HD.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#090a0f',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div className="bg-ambient-vignette" aria-hidden="true" />
        <LibraryProvider>
          <PlayerProvider>
            <Navigation />
            {children}
            <MobileBottomNav />
            <Footer />
          </PlayerProvider>
        </LibraryProvider>
      </body>
    </html>
  );
}
