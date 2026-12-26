import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Signature KhudaMukti ticket-style card with a perforated vertical divider
 * and semicircular top/bottom notches matching the group design system.
 */
export function TicketCard({
  stub,
  children,
  notchColor = 'bg-cream-100',
  hover = true,
  className,
}: {
  stub: React.ReactNode;
  children: React.ReactNode;
  /** Must match the surface color behind the card so notches look punched out. */
  notchColor?: string;
  hover?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        hover ? 'km-ticket-hover' : 'km-ticket',
        'items-stretch',
        className,
      )}
    >
      {/* Left circular-ring stub */}
      <div className="relative flex w-[96px] shrink-0 flex-col items-center justify-center border-r border-dashed border-cream-300 px-3 py-5 sm:w-[104px]">
        {/* Top punch-out notch */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -right-[7px] -top-[7px] h-3.5 w-3.5 rounded-full border border-cream-200',
            notchColor,
          )}
        />
        {/* Bottom punch-out notch */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -bottom-[7px] -right-[7px] h-3.5 w-3.5 rounded-full border border-cream-200',
            notchColor,
          )}
        />
        {stub}
      </div>

      {/* Right content body */}
      <div className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
        {children}
      </div>
    </div>
  );
}
