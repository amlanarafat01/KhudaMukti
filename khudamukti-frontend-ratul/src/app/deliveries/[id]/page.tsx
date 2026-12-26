'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, PackageCheck, Truck } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DeliveryStatusBadge } from '@/components/StatusBadge';
import { RingGauge } from '@/components/RingGauge';
import { SegmentedBar } from '@/components/SegmentedBar';
import { DetailSkeleton } from '@/components/Skeletons';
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
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    if (!user || !Number.isInteger(deliveryId)) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const fetched = await api.getDelivery(deliveryId);
        if (!cancelled) {
          setDelivery(fetched);
          setLoading(false);
        }
        return;
      } catch {
        // Fallback for older backend without GET /deliveries/:id
      }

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
      showToast(`Delivery #${delivery.id} accepted.`, 'success');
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
      showToast(`Status updated to ${status.replace('_', ' ')}.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Status update failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !delivery) return;
    setBusy(true);
    try {
      await api.deleteDelivery(delivery.id);
      removeTrackedDelivery(user.id, delivery.id);
      showToast(`Delivery #${delivery.id} deleted.`, 'success');
      router.push('/deliveries');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Delete failed', 'error');
      setBusy(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) return <DetailSkeleton />;

  if (!delivery) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10 sm:px-6">
        <Link href="/deliveries" className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest-900">
          <ArrowLeft className="h-3.5 w-3.5" />
          All deliveries
        </Link>
        <div className="km-card p-10 text-center">
          <h2 className="font-display text-xl font-bold text-ink">Delivery #{params.id} not found</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            It may have been deleted or assigned to another volunteer.
          </p>
        </div>
      </div>
    );
  }

  const step = deliveryStepIndex(delivery.status);
  const pct = deliveryProgress(delivery.status);
  const title = delivery.claim?.listing?.title || `Delivery #${delivery.id}`;
  const isDone = delivery.status === 'DELIVERED';

  const rows: Array<[string, string]> = [
    ['Pickup address', delivery.claim?.listing?.pickupAddress || `Linked to claim #${delivery.claimId}`],
    ['Receiver', delivery.claim?.receiver?.name || delivery.claim?.receiverId || 'Verified receiver'],
    ['Volunteer', delivery.volunteer?.name || delivery.volunteerId || 'Not assigned yet'],
    ['Picked up', formatDateTime(delivery.pickedAt)],
    ['Delivered', formatDateTime(delivery.deliveredAt)],
    ['Posted', formatDateTime(delivery.createdAt)],
    ['Last updated', formatDateTime(delivery.updatedAt)],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <Link
        href="/deliveries"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-forest-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All deliveries
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <DeliveryStatusBadge status={delivery.status} />

          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-forest-900 sm:text-4xl">
            {title}
          </h1>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="km-chip">delivery #{delivery.id}</span>
            <span className="km-chip">claim #{delivery.claimId}</span>
            {delivery.claim?.quantity != null && (
              <span className="km-chip">
                {delivery.claim.quantity} {delivery.claim.listing?.unit || 'units'}
              </span>
            )}
          </div>

          {delivery.claim?.listing?.description && (
            <p className="mt-6 text-sm leading-relaxed text-ink">{delivery.claim.listing.description}</p>
          )}

          <dl className="mt-8 divide-y divide-cream-200 border-t border-cream-200">
            {rows.map(([label, value]) => (
              <div key={label} className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:gap-4">
                <dt className="text-xs font-medium text-ink-subtle">{label}</dt>
                <dd className="text-sm font-semibold text-ink sm:col-span-2">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-3xl bg-forest-900 p-7 text-white shadow-ticket lg:col-span-5">
          <div className="flex items-center gap-5">
            <RingGauge
              value={pct}
              label={isDone ? 'Done' : `${step}/4`}
              tone={isDone ? 'green' : 'amber'}
              size={88}
              strokeWidth={7}
              dark
            />
            <div>
              <p className="text-xs text-forest-200">Status</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-white">
                {delivery.status.replace('_', ' ')}
              </p>
            </div>
          </div>

          <div className="mt-7">
            <p className="text-xs text-forest-200">Workflow progress</p>
            <p className="mt-1 font-display text-3xl font-extrabold text-white">
              {step} <span className="text-base font-normal text-forest-200">of 4 steps</span>
            </p>
            <SegmentedBar value={pct} tone="amber" dark className="mt-3.5" />
          </div>

          <div className="mt-7 flex flex-col gap-3">
            {user?.role === 'VOLUNTEER' && delivery.status === 'OPEN' && (
              <button type="button" disabled={busy} onClick={handleAccept} className="km-btn-amber w-full py-3">
                <Truck className="h-4 w-4" />
                {busy ? 'Accepting...' : 'Accept task'}
              </button>
            )}
            {user?.role === 'VOLUNTEER' && delivery.status === 'ACCEPTED' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatus('PICKED_UP')}
                className="km-btn-amber w-full py-3"
              >
                <PackageCheck className="h-4 w-4" />
                {busy ? 'Updating...' : 'Mark picked up'}
              </button>
            )}
            {user?.role === 'VOLUNTEER' && delivery.status === 'PICKED_UP' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatus('DELIVERED')}
                className="km-btn-amber w-full py-3"
              >
                <CheckCircle2 className="h-4 w-4" />
                {busy ? 'Updating...' : 'Mark delivered'}
              </button>
            )}
            {isDone && (
              <div className="rounded-full border border-fresh-500/40 bg-fresh-500/15 px-4 py-2.5 text-center text-xs font-semibold text-fresh-50">
                Delivery completed — receiver can now review the donor
              </div>
            )}
            {user?.role === 'ADMIN' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowDeleteModal(true)}
                className="km-btn-outline-dark w-full py-3"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={showDeleteModal}
        title={`Delete delivery #${delivery.id}?`}
        description="This permanently removes the delivery task from the database."
        confirmLabel="Delete delivery"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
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
