'use client';

import React, { useState, useEffect } from 'react';

const actorPhotoCache = new Map<string, string | null>();
const MAX_CACHE_ENTRIES = 200;

interface CastAvatarProps {
  name: string;
  role?: string;
  size?: number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarColor(name: string): { bg: string; text: string } {
  const gradients = [
    { bg: 'linear-gradient(135deg, #1e3a8a, #0f172a)', text: '#93c5fd' },
    { bg: 'linear-gradient(135deg, #3730a3, #1e1b4b)', text: '#c7d2fe' },
    { bg: 'linear-gradient(135deg, #581c87, #2e1065)', text: '#e9d5ff' },
    { bg: 'linear-gradient(135deg, #831843, #500724)', text: '#fbcfe8' },
    { bg: 'linear-gradient(135deg, #14532d, #052e16)', text: '#bbf7d0' },
    { bg: 'linear-gradient(135deg, #713f12, #3b1e08)', text: '#fde68a' },
    { bg: 'linear-gradient(135deg, #1e293b, #0f172a)', text: '#cbd5e1' },
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return gradients[Math.abs(hash) % gradients.length];
}

function setBoundedCache(key: string, val: string | null) {
  if (actorPhotoCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = actorPhotoCache.keys().next().value;
    if (oldest) actorPhotoCache.delete(oldest);
  }
  actorPhotoCache.set(key, val);
}

export function CastAvatar({ name, role = 'Starring', size = 78 }: CastAvatarProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(actorPhotoCache.get(name) ?? null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (actorPhotoCache.has(name)) {
      setPhotoUrl(actorPhotoCache.get(name) ?? null);
      return;
    }

    let isMounted = true;
    const controller = new AbortController();

    fetch(`/api/cast/image?name=${encodeURIComponent(name)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isMounted) return;
        const url = data?.url || null;
        setBoundedCache(name, url);
        setPhotoUrl(url);
      })
      .catch(() => {
        if (!isMounted) return;
        setBoundedCache(name, null);
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [name]);

  const initials = getInitials(name);
  const { bg, text } = getAvatarColor(name);

  return (
    <div className="cast-card">
      <div
        className="cast-avatar-box"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          background: bg,
        }}
      >
        {photoUrl && !hasError ? (
          <img
            src={photoUrl}
            alt={name}
            loading="lazy"
            className="cast-img"
            onError={() => {
              setHasError(true);
              setBoundedCache(name, null);
            }}
          />
        ) : (
          <span
            style={{
              fontSize: `${Math.round(size * 0.32)}px`,
              fontWeight: 800,
              color: text,
              letterSpacing: '0.04em',
              userSelect: 'none',
            }}
            aria-hidden="true"
          >
            {initials}
          </span>
        )}
      </div>

      <div className="cast-name" title={name}>
        {name}
      </div>
      <div className="cast-role">{role}</div>
    </div>
  );
}

export default CastAvatar;
