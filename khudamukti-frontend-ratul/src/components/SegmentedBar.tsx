import React from 'react';
import { cn } from '@/lib/utils';

export type SegmentTone = 'green' | 'amber' | 'red' | 'muted';

const ACTIVE_COLOR: Record<SegmentTone, string> = {
  green: 'bg-fresh-500',
  amber: 'bg-amberx-500',
  red: 'bg-brick-500',
  muted: 'bg-ink-subtle',
};

export function SegmentedBar({
  value,
  max = 100,
  segments = 10,
  tone = 'green',
  dark = false,
  className,
}: {
  value: number;
  max?: number;
  segments?: number;
  tone?: SegmentTone;
  dark?: boolean;
  className?: string;
}) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const filled = Math.round(ratio * segments);
  const track = dark ? 'bg-white/15' : 'bg-cream-200';

  return (
    <div className={cn('flex items-center gap-1', className)} aria-hidden="true">
      {Array.from({ length: segments }).map((_, idx) => (
        <span
          key={idx}
          className={cn(
            'h-1.5 flex-1 rounded-full transition-colors duration-300',
            idx < filled ? ACTIVE_COLOR[tone] : track,
          )}
        />
      ))}
    </div>
  );
}
