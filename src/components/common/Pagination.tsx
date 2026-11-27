import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (newPage: number) => void;
}

export function Pagination({ page, totalPages, total, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination-bar" aria-label="Channel directory pagination">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="pagination-btn"
      >
        <ChevronLeft size={16} aria-hidden="true" />
        <span>Previous</span>
      </button>

      <span className="pagination-info">
        Page <strong style={{ color: '#fff' }}>{page}</strong> of{' '}
        <strong style={{ color: '#fff' }}>{totalPages}</strong> ({total.toLocaleString()} channels)
      </span>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="pagination-btn"
      >
        <span>Next</span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
