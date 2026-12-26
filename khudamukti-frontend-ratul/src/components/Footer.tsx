import React from 'react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-auto bg-forest-900 text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-2xl font-bold tracking-tight text-white">KhudaMukti</p>
          <p className="mt-1 text-xs text-forest-200">No food wasted, no one hungry.</p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-forest-100">
          <Link href="/deliveries" className="transition-colors hover:text-amberx-400">
            Deliveries
          </Link>
          <Link href="/reviews" className="transition-colors hover:text-amberx-400">
            Reviews
          </Link>
          <Link href="/audit-logs" className="transition-colors hover:text-amberx-400">
            Audit Logs
          </Link>
          <Link href="/login" className="transition-colors hover:text-amberx-400">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
