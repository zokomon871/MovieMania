import React from 'react';

export function LoadingSpinner({ label = 'Loading broadcast channels...' }: { label?: string }) {
  return (
    <div className="loading-spinner-wrap" role="status" aria-live="polite">
      <div className="loading-spinner-ring" aria-hidden="true" />
      <p className="loading-spinner-label">{label}</p>
    </div>
  );
}
