'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { useRovingKeyboard } from '@/hooks/useRovingKeyboard';

type Theme = 'crimson' | 'ocean' | 'violet' | 'emerald';

const THEMES: { id: Theme; label: string; color: string }[] = [
  { id: 'crimson', label: 'Cinema Red', color: '#e50914' },
  { id: 'ocean', label: 'Ocean Blue', color: '#3b82f6' },
  { id: 'violet', label: 'Royal Violet', color: '#8b5cf6' },
  { id: 'emerald', label: 'Emerald', color: '#10b981' },
];

interface ThemePickerProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ThemePicker({ open: controlledOpen, onOpenChange }: ThemePickerProps = {}) {
  const [theme, setTheme] = useState<Theme>('crimson');
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;

  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(open) : next;
    if (onOpenChange) onOpenChange(resolved);
    else setInternalOpen(resolved);
  };

  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const { handleKeyDown: handleMenuKeys } = useRovingKeyboard<HTMLDivElement>(
    panelRef,
    'button.theme-picker-option'
  );

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (THEMES.some((item) => item.id === current)) setTheme(current as Theme);
  }, []);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => {
      const selected = panelRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      const first = panelRef.current?.querySelector<HTMLElement>('button.theme-picker-option');
      (selected || first)?.focus();
    });

    const closeOnOutside = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const chooseTheme = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    setOpen(false);
    buttonRef.current?.focus();
    try {
      localStorage.setItem('moviemania_theme', next);
    } catch {
      /* Storage may be unavailable. */
    }
  };

  return (
    <div className="theme-picker" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="nav-icon-action theme-picker-trigger"
        aria-label="Change color theme"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? 'color-theme-options' : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <Palette size={19} aria-hidden="true" />
      </button>
      {open && (
        <div
          id="color-theme-options"
          ref={panelRef}
          className="theme-picker-panel"
          role="menu"
          aria-label="Color theme options"
          onKeyDown={handleMenuKeys}
        >
          <p className="theme-picker-title">Color theme</p>
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitemradio"
              aria-checked={theme === item.id}
              className="theme-picker-option"
              aria-pressed={theme === item.id}
              onClick={() => chooseTheme(item.id)}
            >
              <span className="theme-picker-swatch" style={{ backgroundColor: item.color }} aria-hidden="true" />
              <span>{item.label}</span>
              {theme === item.id && <Check size={17} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
