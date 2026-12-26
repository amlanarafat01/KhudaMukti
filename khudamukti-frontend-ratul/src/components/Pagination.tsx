'use client';

import React from 'react';

export function Pagination({
  page,
  pages,
  total,
  label = 'items',
  onPageChange,
}: {
  page: number;
  pages: number;
  total: number;
  label?: string;
  onPageChange: (page: number) => void;
}) {
  if (pages <= 1 && total <= 20) return null;

  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="km-btn-outline px-4 py-1.5 text-xs"
      >
        Previous
      </button>
      <p className="text-xs text-ink-muted">
        Page <span className="font-semibold text-ink">{page}</span> of{' '}
        <span className="font-semibold text-ink">{Math.max(1, pages)}</span> ({total} {label})
      </p>
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pages}
        className="km-btn-outline px-4 py-1.5 text-xs"
      >
        Next
      </button>
    </div>
  );
}
