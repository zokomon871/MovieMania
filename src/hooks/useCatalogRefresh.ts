'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const REFRESH_MS = 3 * 60 * 1000;

export function useCatalogRefresh(): void {
  const router = useRouter();

  useEffect(() => {
    let lastRefresh = Date.now();
    const refreshIfDue = () => {
      if (document.hidden || Date.now() - lastRefresh < REFRESH_MS) return;
      lastRefresh = Date.now();
      router.refresh();
    };

    const timer = window.setInterval(refreshIfDue, REFRESH_MS);
    document.addEventListener('visibilitychange', refreshIfDue);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfDue);
    };
  }, [router]);
}
