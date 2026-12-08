'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const STALE_AFTER_MS = 15 * 60 * 1000;

export function useCatalogRefresh() {
  const router = useRouter();
  const [hasUpdate, setHasUpdate] = useState(false);
  const lastKnownTotalRef = useRef<number | null>(null);
  const lastCheckRef = useRef<number>(Date.now());

  useEffect(() => {
    const checkCatalogDelta = async () => {
      if (document.hidden) return;
      if (Date.now() - lastCheckRef.current < STALE_AFTER_MS) return;
      lastCheckRef.current = Date.now();

      try {
        const res = await fetch('/api/stats', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const total = Number(data?.total ?? 0);
        if (lastKnownTotalRef.current === null) {
          lastKnownTotalRef.current = total;
          return;
        }
        if (total > 0 && total !== lastKnownTotalRef.current) {
          lastKnownTotalRef.current = total;
          setHasUpdate(true);
        }
      } catch {
        // Ignore transient offline checks cleanly
      }
    };

    document.addEventListener('visibilitychange', checkCatalogDelta);
    return () => {
      document.removeEventListener('visibilitychange', checkCatalogDelta);
    };
  }, []);

  const refreshNow = useCallback(() => {
    setHasUpdate(false);
    router.refresh();
  }, [router]);

  const dismissUpdate = useCallback(() => {
    setHasUpdate(false);
  }, []);

  return { hasUpdate, refreshNow, dismissUpdate };
}
