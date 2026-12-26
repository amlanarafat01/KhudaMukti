import React from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'green' | 'blue' | 'amber' | 'red' | 'gray';

const STYLES: Record<BadgeVariant, string> = {
  green: 'border-brand-200 bg-brand-50 text-brand-700',
  blue: 'border-blue-200 bg-blue-50 text-blue-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-700',
  red: 'border-red-200 bg-red-50 text-red-700',
  gray: 'border-gray-200 bg-gray-100 text-gray-600',
};

export function StatusBadge({
  label,
  variant = 'gray',
  className,
}: {
  label: string;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        STYLES[variant],
        className,
      )}
    >
      {label}
    </span>
  );
}

export function DeliveryStatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'OPEN':
      return <StatusBadge label="Open" variant="green" />;
    case 'ACCEPTED':
      return <StatusBadge label="Accepted" variant="blue" />;
    case 'PICKED_UP':
      return <StatusBadge label="Picked Up" variant="amber" />;
    case 'DELIVERED':
      return <StatusBadge label="Delivered" variant="green" />;
    case 'CANCELLED':
      return <StatusBadge label="Cancelled" variant="red" />;
    default:
      return <StatusBadge label={status} variant="gray" />;
  }
}

export function AuditActionBadge({ action }: { action: string }) {
  switch (action.toUpperCase()) {
    case 'CREATE':
      return <StatusBadge label="CREATE" variant="green" />;
    case 'UPDATE':
      return <StatusBadge label="UPDATE" variant="blue" />;
    case 'DELETE':
      return <StatusBadge label="DELETE" variant="red" />;
    default:
      return <StatusBadge label={action} variant="gray" />;
  }
}
