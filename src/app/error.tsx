'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application error caught by boundary:', error);
  }, [error]);

  return (
    <main id="main-content" tabIndex={-1} className="error-page-container">
      <div className="error-page-card">
        <div className="error-badge error-badge-danger">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>500 BROADCAST ERROR</span>
        </div>

        <h1 className="error-title">Signal Interrupted</h1>

        <p className="error-description">
          An unexpected error occurred while loading this page. You can try refreshing the connection or return home.
        </p>

        <div className="error-actions">
          <button type="button" onClick={() => reset()} className="error-btn-primary">
            <RotateCcw size={18} aria-hidden="true" />
            <span>Retry Connection</span>
          </button>
          <Link href="/" className="error-btn-secondary">
            <Home size={18} aria-hidden="true" />
            <span>Return to Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
