import React from 'react';
import Link from 'next/link';
import { RingGauge } from '@/components/RingGauge';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl bg-forest-900 px-8 py-12 text-center text-white shadow-ticket">
        <RingGauge value={0} max={100} label="404" tone="amber" size={88} strokeWidth={7} dark />
        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-forest-200">
          That ticket or board does not exist. Head back home to continue tracking deliveries,
          reviews and audit logs.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="km-btn-amber">
            Back home
          </Link>
          <Link href="/deliveries" className="km-btn-outline-dark">
            Deliveries board
          </Link>
        </div>
      </div>
    </div>
  );
}
