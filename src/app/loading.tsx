import React from 'react';

export default function GlobalLoading() {
  return (
    <div className="container page-skeleton-shell" aria-busy="true" aria-label="Loading content">
      <div className="skeleton-hero-box skeleton" />
      <div className="skeleton-shelf-title skeleton" />
      <div className="skeleton-cards-row">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="skeleton-poster-card skeleton" />
        ))}
      </div>
      <div className="skeleton-shelf-title skeleton" />
      <div className="skeleton-cards-row">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="skeleton-poster-card skeleton" />
        ))}
      </div>
    </div>
  );
}
