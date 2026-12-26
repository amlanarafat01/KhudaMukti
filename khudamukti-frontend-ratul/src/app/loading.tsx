import React from 'react';
import { TicketGridSkeleton } from '@/components/Skeletons';

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
      <div className="space-y-2">
        <div className="h-9 w-60 animate-pulse rounded-full bg-cream-200" />
        <div className="h-4 w-80 animate-pulse rounded-full bg-cream-200/80" />
      </div>
      <TicketGridSkeleton count={6} />
    </div>
  );
}
