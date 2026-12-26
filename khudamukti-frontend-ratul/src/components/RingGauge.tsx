import React from 'react';
import { cn } from '@/lib/utils';

export type RingTone = 'green' | 'amber' | 'red' | 'muted';

const STROKE_LIGHT: Record<RingTone, string> = {
  green: '#219653',
  amber: '#f4b928',
  red: '#c94a38',
  muted: '#d1d6d1',
};

const TEXT_LIGHT: Record<RingTone, string> = {
  green: 'text-forest-900',
  amber: 'text-forest-900',
  red: 'text-brick-600',
  muted: 'text-forest-900',
};

export function RingGauge({
  value,
  max = 100,
  label,
  sublabel,
  tone = 'green',
  size = 64,
  strokeWidth = 5.5,
  dark = false,
  className,
}: {
  value: number;
  max?: number;
  label: string;
  sublabel?: string;
  tone?: RingTone;
  size?: number;
  strokeWidth?: number;
  dark?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const trackColor = dark ? 'rgba(255,255,255,0.14)' : '#eceee9';
  const strokeColor = dark && tone === 'muted' ? 'rgba(255,255,255,0.22)' : STROKE_LIGHT[tone];

  return (
    <div className={cn('inline-flex flex-col items-center gap-1.5', className)}>
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <span
          className={cn(
            'absolute font-display font-bold leading-none tracking-tight',
            size >= 84 ? 'text-xl' : size >= 64 ? 'text-sm' : 'text-xs',
            dark ? 'text-white' : TEXT_LIGHT[tone],
          )}
        >
          {label}
        </span>
      </div>
      {sublabel && (
        <span className={cn('text-[11px] font-medium leading-none', dark ? 'text-forest-200' : 'text-ink-subtle')}>
          {sublabel}
        </span>
      )}
    </div>
  );
}
