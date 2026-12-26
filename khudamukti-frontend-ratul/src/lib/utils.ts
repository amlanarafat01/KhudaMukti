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

export interface DiffEntry {
  key: string;
  oldVal: unknown;
  newVal: unknown;
}

export function computeDiffEntries(oldVal: unknown, newVal: unknown): DiffEntry[] {
  const keys = new Set<string>();
  const o = oldVal && typeof oldVal === 'object' && !Array.isArray(oldVal)
    ? (oldVal as Record<string, unknown>)
    : {};
  const n = newVal && typeof newVal === 'object' && !Array.isArray(newVal)
    ? (newVal as Record<string, unknown>)
    : {};
  Object.keys(o).forEach((k) => keys.add(k));
  Object.keys(n).forEach((k) => keys.add(k));

  const diffs: DiffEntry[] = [];
  for (const key of keys) {
    if (JSON.stringify(o[key]) !== JSON.stringify(n[key])) {
      diffs.push({ key, oldVal: o[key], newVal: n[key] });
    }
  }
  return diffs;
}

export function summarizeDiffKeys(oldVal: unknown, newVal: unknown): string[] {
  return computeDiffEntries(oldVal, newVal).map((d) => d.key);
}

export function formatInlineValue(value: unknown): string {
  if (value === undefined) return '—';
  if (value === null) return 'null';
  if (typeof value === 'string') return value.length > 80 ? `${value.slice(0, 80)}…` : value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  try {
    const s = JSON.stringify(value);
    return s.length > 80 ? `${s.slice(0, 80)}…` : s;
  } catch {
    return String(value);
  }
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function csvEscape(value: unknown): string {
  const str = value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}
