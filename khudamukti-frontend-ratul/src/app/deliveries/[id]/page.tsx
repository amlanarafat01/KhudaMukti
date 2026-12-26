'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  Truck,
  User,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { DeliveryStatusBadge } from '@/components/StatusBadge';
import {
  loadTrackedDeliveries,
  removeTrackedDelivery,
  saveTrackedDelivery,
} from '@/lib/local-deliveries';
import { deliveryProgress, deliveryStepIndex, formatDateTime } from '@/lib/utils';
import type { Delivery } from '@/types';

function DeliveryDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const deliveryId = Number(params.id);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !Number.isInteger(deliveryId)) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const localList = loadTrackedDeliveries(user.id);
      const foundLocal = localList.find((d) => d.id === deliveryId);
      if (foundLocal) {
        if (!cancelled) {
          setDelivery(foundLocal);
          setLoading(false);
        }
        return;
      }

      if (user.role === 'VOLUNTEER') {
        try {
          const openRes = await api.getOpenDeliveries(1, 100);
          const foundOpen = openRes.items.find((d) => d.id === deliveryId);
          if (!cancelled && foundOpen) setDelivery(foundOpen);
        } catch {
          // ignore
        }
      }
      if (!cancelled) setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user, deliveryId]);

  const handleAccept = async () => {
    if (!user || !delivery) return;
    setBusy(true);
    try {
      const updated = await api.acceptDelivery(delivery.id);
      saveTrackedDelivery(user.id, updated);
      setDelivery(updated);
      showToast(`Delivery #${delivery.id} accepted!`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Accept failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleStatus = async (status: 'PICKED_UP' | 'DELIVERED') => {
    if (!user || !delivery) return;
    setBusy(true);
    try {
      const updated = await api.updateDeliveryStatus(delivery.id, status);
      saveTrackedDelivery(user.id, updated);
      setDelivery(updated);
      showToast(`Status updated to ${status}.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Status update failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !delivery) return;
    if (!window.confirm(`Delivery #${delivery.id} delete korbe?`)) return;
    setBusy(true);
    try {
      await api.deleteDelivery(delivery.id);
      removeTrackedDelivery(user.id, delivery.id);
      showToast(`Delivery #${delivery.id} deleted.`, 'success');
      router.push('/deliveries');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Delete failed', 'error');
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="km-card p-10 text-center text-sm text-gray-500">Delivery details load hocche...</div>;
  }

  if (!delivery) {
    return (
      <div className="space-y-4">
        <Link href="/deliveries" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Back to deliveries
        </Link>
        <div className="km-card p-8 text-center">
          <p className="text-base font-semibold text-gray-900">Delivery #{params.id} pawa jayni</p>
          <p className="mt-1 text-sm text-gray-500">
            Eta open list ba tomar accepted tasks list e nai. Deliveries page theke check koro.
          </p>
        </div>
      </div>
    );
  }

  const step = deliveryStepIndex(delivery.status);
  const pct = deliveryProgress(delivery.status);
  const title = delivery.claim?.listing?.title || `Delivery #${delivery.id}`;

  return (
    <div className="space-y-5">
      <Link href="/deliveries" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
        <ArrowLeft className="h-4 w-4" />
        Back to deliveries
      </Link>

      {/* Exact 2-column detail layout matching Image 4 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left main card */}
        <div className="km-card p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            <DeliveryStatusBadge status={delivery.status} />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="km-chip">delivery #{delivery.id}</span>
            <span className="km-chip">claim #{delivery.claimId}</span>
            {delivery.claim?.quantity != null && (
              <span className="km-chip">
                {delivery.claim.quantity} {delivery.claim.listing?.unit || 'units'}
              </span>
            )}
          </div>

          {delivery.claim?.listing?.description && (
            <p className="mt-4 text-sm text-gray-700">{delivery.claim.listing.description}</p>
          )}

          <div className="mt-5 space-y-2.5 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
              <span>{delivery.claim?.listing?.pickupAddress || 'Pickup address available via claim #' + delivery.claimId}</span>
            </div>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 shrink-0 text-gray-400" />
              <span>
                Receiver: {delivery.claim?.receiver?.name || delivery.claim?.receiverId || 'Verified receiver'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 shrink-0 text-gray-400" />
              <span>
                Volunteer: {delivery.volunteer?.name || delivery.volunteerId || 'Not assigned yet'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-gray-400" />
              <span>
                Picked up: {formatDateTime(delivery.pickedAt)} · Delivered: {formatDateTime(delivery.deliveredAt)}
              </span>
            </div>
          </div>

          {/* Step timeline */}
          <div className="mt-6 grid grid-cols-4 gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3 text-center text-xs">
            {['OPEN', 'ACCEPTED', 'PICKED_UP', 'DELIVERED'].map((s, idx) => {
              const reached = step >= idx + 1;
              return (
                <div
                  key={s}
                  className={
                    reached
                      ? 'rounded-lg bg-brand-50 px-2 py-2 font-semibold text-brand-700'
                      : 'rounded-lg px-2 py-2 text-gray-400'
                  }
                >
                  {s.replace('_', ' ')}
                </div>
              );
            })}
          </div>

          <p className="mt-5 text-xs text-gray-400">
            Created {formatDateTime(delivery.createdAt)} · Updated {formatDateTime(delivery.updatedAt)}
          </p>
        </div>

        {/* Right action card matching Image 4 */}
        <div className="km-card h-fit p-6">
          <p className="text-sm text-gray-500">Workflow progress</p>
          <p className="mt-1 text-3xl font-bold text-brand-600">
            {step} <span className="text-base font-normal text-gray-500">/ 4 steps</span>
          </p>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-brand-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {user?.role === 'VOLUNTEER' && delivery.status === 'OPEN' && (
              <button type="button" disabled={busy} onClick={handleAccept} className="km-btn-primary w-full">
                <Truck className="h-4 w-4" />
                {busy ? 'Accepting...' : 'Accept task'}
              </button>
            )}
            {user?.role === 'VOLUNTEER' && delivery.status === 'ACCEPTED' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatus('PICKED_UP')}
                className="km-btn-primary w-full"
              >
                <PackageCheck className="h-4 w-4" />
                {busy ? 'Updating...' : 'Mark Picked Up'}
              </button>
            )}
            {user?.role === 'VOLUNTEER' && delivery.status === 'PICKED_UP' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatus('DELIVERED')}
                className="km-btn-primary w-full"
              >
                <CheckCircle2 className="h-4 w-4" />
                {busy ? 'Updating...' : 'Mark Delivered'}
              </button>
            )}
            {delivery.status === 'DELIVERED' && (
              <div className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-center text-sm font-medium text-brand-700">
                Delivery completed!
              </div>
            )}
            {user?.role === 'ADMIN' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="km-btn-danger-outline w-full"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DeliveryDetailPage() {
  return (
    <AuthGate allowedRoles={['VOLUNTEER', 'ADMIN']}>
      <DeliveryDetailContent />
    </AuthGate>
  );
}
