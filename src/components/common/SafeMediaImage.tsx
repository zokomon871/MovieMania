'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { FALLBACK_POSTER } from '@/lib/mediaUtils';

const OPTIMIZED_REMOTE_HOSTS = new Set([
  'image.tmdb.org',
  'images.metahub.space',
  'live.metahub.space',
  'upload.wikimedia.org',
]);

function canUseNextOptimization(src: string): boolean {
  if (src.startsWith('/media/')) return true;
  try {
    const parsed = new URL(src);
    return OPTIMIZED_REMOTE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

interface SafeMediaImageProps {
  src: string;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
  fallbackSrc?: string;
}

export function SafeMediaImage({
  src,
  alt,
  fill = false,
  width,
  height,
  sizes,
  priority = false,
  className,
  fallbackSrc = FALLBACK_POSTER,
}: SafeMediaImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState(src || fallbackSrc);

  useEffect(() => {
    setResolvedSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  const activeSrc = resolvedSrc || fallbackSrc;
  const optimized = canUseNextOptimization(activeSrc);

  if (fill) {
    return (
      <Image
        src={activeSrc}
        alt={alt}
        fill
        sizes={sizes || '(max-width: 768px) 50vw, 240px'}
        priority={priority}
        unoptimized={!optimized || activeSrc.endsWith('.svg')}
        className={className}
        onError={() => {
          if (activeSrc !== fallbackSrc) setResolvedSrc(fallbackSrc);
        }}
      />
    );
  }

  return (
    <Image
      src={activeSrc}
      alt={alt}
      width={width || 300}
      height={height || 450}
      sizes={sizes || '(max-width: 768px) 160px, 240px'}
      priority={priority}
      unoptimized={!optimized || activeSrc.endsWith('.svg')}
      className={className}
      onError={() => {
        if (activeSrc !== fallbackSrc) setResolvedSrc(fallbackSrc);
      }}
    />
  );
}
