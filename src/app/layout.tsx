import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/next';
import '@/styles/globals.css';
import { LibraryProvider } from '@/context/LibraryContext';
import { PlayerProvider } from '@/context/PlayerContext';
import { Navigation } from '@/components/layout/Navigation';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { Footer } from '@/components/layout/Footer';

const bodyFont = localFont({
  src: '../../public/fonts/dm-sans.woff2',
  variable: '--font-dm-sans',
  weight: '100 1000',
  display: 'swap',
});

const displayFont = localFont({
  src: '../../public/fonts/barlow-condensed-700.woff2',
  variable: '--font-barlow-condensed',
  weight: '700',
  display: 'swap',
});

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
    <html lang="en" className={`${bodyFont.variable} ${displayFont.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('moviemania_theme');if(['ocean','violet','emerald'].includes(t))document.documentElement.dataset.theme=t}catch(e){}` }} />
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
        <Analytics />
      </body>
    </html>
  );
}
