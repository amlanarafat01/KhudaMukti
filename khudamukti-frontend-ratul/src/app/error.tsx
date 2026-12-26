'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('KhudaMukti UI error:', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-cream-200 bg-white px-8 py-12 text-center shadow-ticket">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brick-50 text-brick-600">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h1 className="font-display text-2xl font-bold text-forest-900">Something went wrong</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {error.message || 'An unexpected error occurred while rendering this page.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="km-btn-amber">
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
          <Link href="/" className="km-btn-outline">
            Back home
          </Link>
        </div>
      </div>
    </div>
  );
}
