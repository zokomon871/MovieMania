'use client';

import React, { useCallback } from 'react';

export function useRovingKeyboard<T extends HTMLElement = HTMLElement>(
  containerRef: React.RefObject<HTMLElement | null>,
  itemSelector = '[role="menuitem"]:not([disabled]), [role="option"]:not([disabled]), button:not([disabled])'
) {
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<T>) => {
      const root = containerRef.current;
      if (!root) return;

      const items = Array.from(root.querySelectorAll<HTMLElement>(itemSelector)).filter(
        (el) => el.getAttribute('aria-hidden') !== 'true'
      );
      if (items.length === 0) return;

      const currentIdx = items.indexOf(document.activeElement as HTMLElement);

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = currentIdx === -1 ? 0 : (currentIdx + 1) % items.length;
        items[next]?.focus();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = currentIdx <= 0 ? items.length - 1 : currentIdx - 1;
        items[prev]?.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    },
    [containerRef, itemSelector]
  );

  return { handleKeyDown };
}
