import type { Delivery } from '@/types';

/**
 * The merged NestJS backend exposes GET /deliveries/open, PATCH /deliveries/:id/accept,
 * PATCH /deliveries/:id/status, POST /deliveries and DELETE /deliveries/:id — it does not yet
 * expose GET /deliveries/my. To give volunteers a smooth workflow across reloads, we cache the
 * Delivery objects returned by the server right after accept/status-update, scoped by user ID.
 */
function storageKey(userId: string) {
  return `km_volunteer_deliveries_${userId}`;
}

export function loadTrackedDeliveries(userId: string): Delivery[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Delivery[]) : [];
  } catch {
    return [];
  }
}

export function saveTrackedDelivery(userId: string, delivery: Delivery): Delivery[] {
  if (typeof window === 'undefined' || !userId) return [delivery];
  const current = loadTrackedDeliveries(userId);
  const idx = current.findIndex((item) => item.id === delivery.id);
  const next = idx >= 0 ? current.map((item) => (item.id === delivery.id ? delivery : item)) : [delivery, ...current];
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function removeTrackedDelivery(userId: string, deliveryId: number): Delivery[] {
  if (typeof window === 'undefined' || !userId) return [];
  const next = loadTrackedDeliveries(userId).filter((item) => item.id !== deliveryId);
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
