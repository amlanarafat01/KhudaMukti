import React from 'react';
import { cn } from '@/lib/utils';

type DotTone = 'green' | 'amber' | 'red' | 'blue' | 'muted';

const DOT_CLASS: Record<DotTone, string> = {
  green: 'bg-fresh-500',
  amber: 'bg-amberx-500',
  red: 'bg-brick-500',
  blue: 'bg-sky-500',
  muted: 'bg-ink-subtle',
};

const TEXT_LIGHT: Record<DotTone, string> = {
  green: 'text-ink',
  amber: 'text-ink',
  red: 'text-brick-600',
  blue: 'text-ink',
  muted: 'text-ink-muted',
};

/**
 * Minimal dot + text status indicator matching the group's redesigned UI (e.g. "• Available", "• Expired").
 */
export function StatusBadge({
  label,
  variant = 'muted',
  dark = false,
  className,
}: {
  label: string;
  variant?: DotTone;
  dark?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 text-xs font-medium',
        dark ? 'text-forest-100' : TEXT_LIGHT[variant],
        className,
      )}
    >
      <span className={cn('h-2 w-2 rounded-full', DOT_CLASS[variant])} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function DeliveryStatusBadge({ status, dark = false }: { status: string; dark?: boolean }) {
  switch (status) {
    case 'OPEN':
      return <StatusBadge label="Open" variant="green" dark={dark} />;
    case 'ACCEPTED':
      return <StatusBadge label="Accepted" variant="amber" dark={dark} />;
    case 'PICKED_UP':
      return <StatusBadge label="Picked up" variant="amber" dark={dark} />;
    case 'DELIVERED':
      return <StatusBadge label="Delivered" variant="green" dark={dark} />;
    case 'CANCELLED':
      return <StatusBadge label="Cancelled" variant="muted" dark={dark} />;
    default:
      return <StatusBadge label={status} variant="muted" dark={dark} />;
  }
}

export function AuditActionBadge({ action, dark = false }: { action: string; dark?: boolean }) {
  switch (action.toUpperCase()) {
    case 'CREATE':
      return <StatusBadge label="Create" variant="green" dark={dark} />;
    case 'UPDATE':
      return <StatusBadge label="Update" variant="amber" dark={dark} />;
    case 'DELETE':
      return <StatusBadge label="Delete" variant="red" dark={dark} />;
    default:
      return <StatusBadge label={action} variant="muted" dark={dark} />;
  }
}
