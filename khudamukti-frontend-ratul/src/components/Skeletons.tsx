import React from 'react';

export function TicketGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading cards">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="relative flex overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-ticket"
        >
          <div className="relative flex w-[96px] shrink-0 flex-col items-center justify-center border-r border-dashed border-cream-300 px-3 py-5 sm:w-[104px]">
            <span className="pointer-events-none absolute -right-[7px] -top-[7px] h-3.5 w-3.5 rounded-full border border-cream-200 bg-cream-100" />
            <span className="pointer-events-none absolute -bottom-[7px] -right-[7px] h-3.5 w-3.5 rounded-full border border-cream-200 bg-cream-100" />
            <div className="h-14 w-14 animate-pulse rounded-full bg-cream-200" />
            <div className="mt-2 h-2.5 w-8 animate-pulse rounded-full bg-cream-200" />
          </div>
          <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="h-4 w-3/5 animate-pulse rounded-full bg-cream-200" />
                <div className="h-3 w-12 animate-pulse rounded-full bg-cream-200" />
              </div>
              <div className="h-3 w-20 animate-pulse rounded-full bg-cream-200/80" />
              <div className="h-3 w-4/5 animate-pulse rounded-full bg-cream-200/70" />
            </div>
            <div className="mt-5 space-y-2">
              <div className="h-3 w-24 animate-pulse rounded-full bg-cream-200/80" />
              <div className="flex gap-1">
                {Array.from({ length: 8 }).map((__, sIdx) => (
                  <span key={sIdx} className="h-1.5 flex-1 animate-pulse rounded-full bg-cream-200" />
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AuditListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-label="Loading audit logs">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-ticket"
        >
          <div className="flex w-[84px] shrink-0 items-center justify-center border-r border-dashed border-cream-300 py-4 sm:w-[92px]">
            <div className="h-12 w-12 animate-pulse rounded-full bg-cream-200" />
          </div>
          <div className="flex flex-1 items-center justify-between gap-4 px-5 py-4">
            <div className="space-y-2">
              <div className="h-4 w-40 animate-pulse rounded-full bg-cream-200" />
              <div className="h-3 w-56 animate-pulse rounded-full bg-cream-200/75" />
            </div>
            <div className="h-7 w-24 animate-pulse rounded-full bg-cream-200/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12" aria-label="Loading details">
      <div className="h-4 w-24 animate-pulse rounded-full bg-cream-200" />
      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="h-4 w-20 animate-pulse rounded-full bg-cream-200" />
          <div className="h-10 w-3/4 animate-pulse rounded-full bg-cream-200" />
          <div className="flex gap-2">
            <div className="h-6 w-24 animate-pulse rounded-full bg-cream-200" />
            <div className="h-6 w-20 animate-pulse rounded-full bg-cream-200" />
          </div>
          <div className="mt-6 space-y-4 border-t border-cream-200 pt-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="grid grid-cols-3 gap-4">
                <div className="h-3.5 w-24 animate-pulse rounded-full bg-cream-200/80" />
                <div className="col-span-2 h-4 w-2/3 animate-pulse rounded-full bg-cream-200" />
              </div>
            ))}
          </div>
        </div>
        <div className="h-72 animate-pulse rounded-3xl bg-forest-900/85 lg:col-span-5" />
      </div>
    </div>
  );
}
