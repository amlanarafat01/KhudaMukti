import type { DeliveryStatus } from '@/types';

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function timeAgo(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function deliveryProgress(status: DeliveryStatus): number {
  switch (status) {
    case 'OPEN':
      return 25;
    case 'ACCEPTED':
      return 50;
    case 'PICKED_UP':
      return 75;
    case 'DELIVERED':
      return 100;
    default:
      return 0;
  }
}

export function deliveryStepIndex(status: DeliveryStatus): number {
  switch (status) {
    case 'OPEN':
      return 1;
    case 'ACCEPTED':
      return 2;
    case 'PICKED_UP':
      return 3;
    case 'DELIVERED':
      return 4;
    default:
      return 0;
  }
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function prettyJson(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function summarizeDiffKeys(oldVal: unknown, newVal: unknown): string[] {
  const keys = new Set<string>();
  if (oldVal && typeof oldVal === 'object' && !Array.isArray(oldVal)) {
    Object.keys(oldVal as Record<string, unknown>).forEach((k) => keys.add(k));
  }
  if (newVal && typeof newVal === 'object' && !Array.isArray(newVal)) {
    Object.keys(newVal as Record<string, unknown>).forEach((k) => keys.add(k));
  }
  const changed: string[] = [];
  const o = (oldVal ?? {}) as Record<string, unknown>;
  const n = (newVal ?? {}) as Record<string, unknown>;
  for (const key of keys) {
    if (JSON.stringify(o[key]) !== JSON.stringify(n[key])) {
      changed.push(key);
    }
  }
  return changed;
}
