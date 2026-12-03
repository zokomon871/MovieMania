'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';

type Theme = 'crimson' | 'ocean' | 'violet' | 'emerald';

const THEMES: { id: Theme; label: string; color: string }[] = [
  { id: 'crimson', label: 'Cinema Red', color: '#e50914' },
  { id: 'ocean', label: 'Ocean Blue', color: '#3b82f6' },
  { id: 'violet', label: 'Royal Violet', color: '#8b5cf6' },
  { id: 'emerald', label: 'Emerald', color: '#10b981' },
];

export function ThemePicker() {
  const [theme, setTheme] = useState<Theme>('crimson');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (THEMES.some((item) => item.id === current)) setTheme(current as Theme);
  }, []);

  useEffect(() => {
    if (!open) return;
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
  }, [open]);

  const chooseTheme = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    setOpen(false);
    buttonRef.current?.focus();
    try { localStorage.setItem('moviemania_theme', next); } catch { /* Storage may be unavailable. */ }
  };

  return (
    <div className="theme-picker" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="nav-icon-action theme-picker-trigger"
        aria-label="Change color theme"
        aria-expanded={open}
        aria-controls={open ? 'color-theme-options' : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <Palette size={19} aria-hidden="true" />
      </button>
      {open && (
        <div id="color-theme-options" className="theme-picker-panel" role="group" aria-label="Color theme options">
          <p className="theme-picker-title">Color theme</p>
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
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
