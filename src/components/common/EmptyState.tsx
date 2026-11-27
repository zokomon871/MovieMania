import React from 'react';
import { Tv, RefreshCw } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  message?: string;
  onReset?: () => void;
}

export function EmptyState({
  title = 'No channels found',
  message = 'Try adjusting your search criteria, clearing filters, or browsing other categories.',
  onReset,
}: EmptyStateProps) {
  return (
    <div className="empty-state-card">
      <div className="empty-state-icon" aria-hidden="true">
        <Tv size={32} />
      </div>
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-desc">{message}</p>
      {onReset && (
        <button type="button" onClick={onReset} className="error-btn-primary">
          <RefreshCw size={16} aria-hidden="true" />
          <span>Reset All Filters</span>
        </button>
      )}
    </div>
  );
}
