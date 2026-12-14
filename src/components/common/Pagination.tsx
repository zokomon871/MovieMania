import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages?: number;
  total?: number;
  hasMore?: boolean;
  itemLabel?: string;
  ariaLabel?: string;
  disabled?: boolean;
  onPageChange: (newPage: number) => void;
}

export function Pagination({
  page,
  totalPages,
  total,
  hasMore = false,
  itemLabel = 'channels',
  ariaLabel = 'Channel directory pagination',
  disabled = false,
  onPageChange,
}: PaginationProps) {
  const hasKnownTotal = typeof totalPages === 'number';
  if (hasKnownTotal ? totalPages <= 1 : page <= 1 && !hasMore) return null;

  const isPrevDisabled = disabled || page <= 1;
  const isNextDisabled = disabled || (hasKnownTotal ? page >= totalPages : !hasMore);

  return (
    <nav className="pagination-bar" aria-label={ariaLabel}>
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={isPrevDisabled}
        className="pagination-btn"
      >
        <ChevronLeft size={16} aria-hidden="true" />
        <span>Previous</span>
      </button>

      <span className="pagination-info">
        Page <strong style={{ color: '#fff' }}>{page}</strong>
        {hasKnownTotal && (
          <>
            {' '}of <strong style={{ color: '#fff' }}>{totalPages}</strong>
          </>
        )}
        {typeof total === 'number' && ` (${total.toLocaleString()} ${itemLabel})`}
      </span>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={isNextDisabled}
        className="pagination-btn"
      >
        <span>Next</span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
