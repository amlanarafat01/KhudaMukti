'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  MapPin,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Truck,
  User,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DeliveryStatusBadge } from '@/components/StatusBadge';
import { RingGauge, type RingTone } from '@/components/RingGauge';
import { SegmentedBar } from '@/components/SegmentedBar';
import { TicketCard } from '@/components/TicketCard';
import { TicketGridSkeleton } from '@/components/Skeletons';
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/EmptyState';
import {
  loadTrackedDeliveries,
  removeTrackedDelivery,
  saveTrackedDelivery,
} from '@/lib/local-deliveries';
import { cn, deliveryProgress, deliveryStepIndex, formatDateTime, timeAgo } from '@/lib/utils';
import type { ClaimSummary, Delivery, DeliveryStatus } from '@/types';

const STATUS_TABS: Array<{ key: 'ALL' | 'OPEN' | 'ACCEPTED' | 'PICKED_UP' | 'DELIVERED'; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'OPEN', label: 'Open' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'PICKED_UP', label: 'Picked up' },
  { key: 'DELIVERED', label: 'Delivered' },
];

function statusTone(status: string): RingTone {
  switch (status) {
    case 'OPEN':
      return 'green';
    case 'ACCEPTED':
      return 'amber';
    case 'PICKED_UP':
      return 'amber';
    case 'DELIVERED':
      return 'green';
    default:
      return 'muted';
  }
}

function DeliveriesContent() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [openDeliveries, setOpenDeliveries] = useState<Delivery[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [tracked, setTracked] = useState<Delivery[]>([]);
  const [usingServerMy, setUsingServerMy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'ACCEPTED' | 'PICKED_UP' | 'DELIVERED'>('ALL');

  // Admin states
  const [claimIdInput, setClaimIdInput] = useState('');
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [creating, setCreating] = useState(false);
  const [adminDeliveries, setAdminDeliveries] = useState<Delivery[]>([]);
  const [adminMeta, setAdminMeta] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [adminUsingServer, setAdminUsingServer] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isVolunteer = user?.role === 'VOLUNTEER';
  const isAdmin = user?.role === 'ADMIN';

  const loadVolunteerData = useCallback(
    async (page = 1) => {
      if (!user || !isVolunteer) return;
      setLoading(true);
      try {
        const res = await api.getOpenDeliveries(page, 20);
        setOpenDeliveries(res.items);
        setMeta(res.meta);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Could not load open deliveries', 'error');
      }

      // Prefer real DB endpoint GET /deliveries/my; fall back cleanly to localStorage cache if unavailable
      try {
        const myRes = await api.getMyDeliveries(1, 50);
        setTracked(myRes.items);
        setUsingServerMy(true);
      } catch {
        setTracked(loadTrackedDeliveries(user.id));
        setUsingServerMy(false);
      } finally {
        setLoading(false);
      }
    },
    [user, isVolunteer, showToast],
  );

  const loadAdminData = useCallback(
    async (page = 1) => {
      if (!user || !isAdmin) return;
      setLoading(true);
      const statusParam = statusFilter === 'ALL' ? undefined : (statusFilter as DeliveryStatus);
      try {
        const allRes = await api.getAllDeliveries(page, 20, statusParam);
        setAdminDeliveries(allRes.items);
        setAdminMeta(allRes.meta);
        setAdminUsingServer(true);
      } catch {
        setAdminDeliveries(loadTrackedDeliveries(user.id));
        setAdminUsingServer(false);
      }

      try {
        const res = await api.getClaims(1, 50);
        setClaims(res.items);
      } catch {
        // optional dropdown helper
      } finally {
        setLoading(false);
      }
    },
    [user, isAdmin, statusFilter],
  );

  useEffect(() => {
    if (isVolunteer) loadVolunteerData(1);
    else if (isAdmin) loadAdminData(1);
  }, [isVolunteer, isAdmin, loadVolunteerData, loadAdminData]);

  const handleAccept = async (delivery: Delivery) => {
    if (!user) return;
    setBusyId(delivery.id);
    try {
      const updated = await api.acceptDelivery(delivery.id);
      saveTrackedDelivery(user.id, updated);
      setTracked((prev) => [updated, ...prev.filter((i) => i.id !== updated.id)]);
      setOpenDeliveries((prev) => prev.filter((item) => item.id !== delivery.id));
      setMeta((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      showToast(`Delivery #${delivery.id} accepted.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to accept delivery', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateStatus = async (delivery: Delivery, nextStatus: 'PICKED_UP' | 'DELIVERED') => {
    if (!user) return;
    setBusyId(delivery.id);
    try {
      const updated = await api.updateDeliveryStatus(delivery.id, nextStatus);
      saveTrackedDelivery(user.id, updated);
      setTracked((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(
        nextStatus === 'PICKED_UP'
          ? `Delivery #${delivery.id} marked as picked up.`
          : `Delivery #${delivery.id} delivered. Receiver can now post a review.`,
        'success',
      );
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update status', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericId = Number(claimIdInput);
    if (!Number.isInteger(numericId) || numericId < 1) {
      showToast('Enter a valid Claim ID (1 or greater).', 'error');
      return;
    }
    setCreating(true);
    try {
      const created = await api.createDelivery(numericId);
      setAdminDeliveries((prev) => [created, ...prev.filter((i) => i.id !== created.id)]);
      setAdminMeta((prev) => ({ ...prev, total: prev.total + 1 }));
      if (user) saveTrackedDelivery(user.id, created);
      setClaimIdInput('');
      showToast(`Delivery #${created.id} created for Claim #${numericId}.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to create delivery', 'error');
    } finally {
      setCreating(false);
    }
  };

  const confirmAdminDelete = async () => {
    if (pendingDeleteId === null) return;
    setDeleting(true);
    try {
      await api.deleteDelivery(pendingDeleteId);
      setAdminDeliveries((prev) => prev.filter((item) => item.id !== pendingDeleteId));
      setAdminMeta((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      if (user) removeTrackedDelivery(user.id, pendingDeleteId);
      showToast(`Delivery #${pendingDeleteId} deleted.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to delete delivery', 'error');
    } finally {
      setDeleting(false);
      setPendingDeleteId(null);
    }
  };

  const combinedMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = (d: Delivery) => {
      if (!q) return true;
      return (
        String(d.id).includes(q) ||
        String(d.claimId).includes(q) ||
        (d.claim?.listing?.title || '').toLowerCase().includes(q) ||
        (d.claim?.listing?.pickupAddress || '').toLowerCase().includes(q) ||
        (d.claim?.receiver?.name || '').toLowerCase().includes(q)
      );
    };

    const filteredOpen =
      statusFilter === 'ALL' || statusFilter === 'OPEN' ? openDeliveries.filter(matches) : [];
    const filteredTracked =
      statusFilter === 'OPEN'
        ? []
        : tracked.filter((d) => {
            if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
            return matches(d);
          });

    return { filteredOpen, filteredTracked };
  }, [openDeliveries, tracked, searchQuery, statusFilter]);

  const renderDeliveryTicket = (d: Delivery, isTrackedCard: boolean) => {
    const step = deliveryStepIndex(d.status);
    const pct = deliveryProgress(d.status);
    const tone = statusTone(d.status);
    const busy = busyId === d.id;
    const title = d.claim?.listing?.title || `Delivery #${d.id}`;

    return (
      <TicketCard
        key={`${isTrackedCard ? 't' : 'o'}-${d.id}`}
        stub={
          <RingGauge
            value={pct}
            label={`${step}/4`}
            sublabel={d.status === 'DELIVERED' ? 'done' : 'step'}
            tone={tone}
          />
        }
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/deliveries/${d.id}`}
              className="line-clamp-2 font-display text-[15px] font-bold leading-snug text-ink hover:text-forest-700"
            >
              {title}
            </Link>
            <DeliveryStatusBadge status={d.status} />
          </div>

          <p className="mt-1 text-xs text-ink-subtle">
            delivery #{d.id}, claim #{d.claimId}
          </p>

          <div className="mt-2.5 space-y-1 text-xs text-ink-muted">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
              <span className="truncate">
                {d.claim?.listing?.pickupAddress || `Pickup linked to claim #${d.claimId}`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
              <span className="truncate">
                {d.claim?.receiver?.name || d.claim?.receiverId || 'Verified receiver'} · {timeAgo(d.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <p className="mb-1.5 text-xs text-ink-muted">
            <strong className="font-semibold text-ink">{step}</strong> of 4 steps
            {d.claim?.quantity != null && (
              <> · {d.claim.quantity} {d.claim.listing?.unit || 'units'}</>
            )}
          </p>
          <SegmentedBar value={pct} tone={tone} />

          <div className="mt-3.5 flex items-center gap-2">
            {!isTrackedCard && d.status === 'OPEN' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAccept(d)}
                className="km-btn-amber flex-1 py-1.5 text-xs"
              >
                <Truck className="h-3.5 w-3.5" />
                {busy ? 'Accepting...' : 'Accept'}
              </button>
            )}
            {isTrackedCard && d.status === 'ACCEPTED' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleUpdateStatus(d, 'PICKED_UP')}
                className="km-btn-forest flex-1 py-1.5 text-xs"
              >
                <PackageCheck className="h-3.5 w-3.5" />
                {busy ? 'Updating...' : 'Picked up'}
              </button>
            )}
            {isTrackedCard && d.status === 'PICKED_UP' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleUpdateStatus(d, 'DELIVERED')}
                className="km-btn-forest flex-1 py-1.5 text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {busy ? 'Updating...' : 'Delivered'}
              </button>
            )}
            {isTrackedCard && d.status === 'DELIVERED' && (
              <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-fresh-50 px-3 py-1.5 text-xs font-medium text-fresh-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Completed
              </span>
            )}
            <Link href={`/deliveries/${d.id}`} className="km-btn-outline px-3.5 py-1.5 text-xs">
              Details
            </Link>
          </div>
        </div>
      </TicketCard>
    );
  };

  if (isAdmin) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-forest-900 sm:text-4xl">
              Deliveries board
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Manage all delivery tasks, create one for a claim, or remove an entry.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadAdminData(adminMeta.page)}
            disabled={loading}
            className="km-btn-outline text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Create Delivery bar */}
        <form onSubmit={handleAdminCreate} className="km-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <input
            type="number"
            min={1}
            required
            value={claimIdInput}
            onChange={(e) => setClaimIdInput(e.target.value)}
            placeholder="Claim ID (e.g. 1)"
            className="km-input flex-1"
          />
          {claims.length > 0 && (
            <select
              className="km-select sm:max-w-[220px]"
              value=""
              onChange={(e) => e.target.value && setClaimIdInput(e.target.value)}
            >
              <option value="">Pick a claim...</option>
              {claims.map((c) => (
                <option key={c.id} value={c.id}>
                  Claim #{c.id} ({c.status})
                </option>
              ))}
            </select>
          )}
          <button type="submit" disabled={creating} className="km-btn-forest shrink-0">
            <Plus className="h-4 w-4" />
            {creating ? 'Creating...' : 'Create delivery'}
          </button>
        </form>

        {/* Status tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={cn(statusFilter === tab.key ? 'km-tab-active' : 'km-tab')}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-ink-subtle">
            {adminUsingServer ? 'Synced with database' : 'Session view (add GET /deliveries on backend)'}
          </span>
        </div>

        {loading ? (
          <TicketGridSkeleton count={6} />
        ) : adminDeliveries.length === 0 ? (
          <EmptyState
            icon={<Truck className="h-5 w-5" />}
            title="No deliveries found"
            description="Create a delivery for a claim above, or wait for receivers to claim food."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {adminDeliveries.map((d) => (
              <TicketCard
                key={d.id}
                stub={
                  <RingGauge
                    value={deliveryProgress(d.status)}
                    label={`#${d.id}`}
                    sublabel="task"
                    tone={statusTone(d.status)}
                  />
                }
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/deliveries/${d.id}`}
                      className="line-clamp-1 font-display text-[15px] font-bold text-ink hover:text-forest-700"
                    >
                      {d.claim?.listing?.title || `Claim #${d.claimId}`}
                    </Link>
                    <DeliveryStatusBadge status={d.status} />
                  </div>
                  <p className="mt-1 text-xs text-ink-subtle">
                    claim #{d.claimId} · {d.volunteer?.name || d.volunteerId || 'unassigned'}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">{formatDateTime(d.createdAt)}</p>
                </div>
                <div className="mt-4">
                  <SegmentedBar value={deliveryProgress(d.status)} tone={statusTone(d.status)} />
                  <div className="mt-3.5 flex items-center gap-2">
                    <Link href={`/deliveries/${d.id}`} className="km-btn-outline flex-1 py-1.5 text-xs">
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(d.id)}
                      className="km-btn-danger-outline px-3.5 py-1.5 text-xs"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </TicketCard>
            ))}
          </div>
        )}

        {adminUsingServer && (
          <Pagination
            page={adminMeta.page}
            pages={adminMeta.pages}
            total={adminMeta.total}
            label="deliveries"
            onPageChange={(p) => loadAdminData(p)}
          />
        )}

        <ConfirmModal
          open={pendingDeleteId !== null}
          title={`Delete delivery #${pendingDeleteId}?`}
          description="This permanently removes the delivery task from the database. You cannot undo this action."
          confirmLabel="Delete delivery"
          loading={deleting}
          onConfirm={confirmAdminDelete}
          onCancel={() => setPendingDeleteId(null)}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-forest-900 sm:text-4xl">
            Deliveries on the board
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">Filter by area, listing or delivery status.</p>
        </div>
        <button
          type="button"
          onClick={() => loadVolunteerData(meta.page)}
          disabled={loading}
          className="km-btn-forest"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Status pill tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={cn(statusFilter === tab.key ? 'km-tab-active' : 'km-tab')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Pill search bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearchQuery(searchInput);
        }}
        className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by area, listing or delivery ID, e.g. Mirpur"
            className="km-input pl-10"
          />
        </div>
        <button type="submit" className="km-btn-forest shrink-0 px-6">
          Search
        </button>
        {(searchQuery || searchInput || statusFilter !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setSearchQuery('');
              setStatusFilter('ALL');
            }}
            className="km-btn-outline shrink-0 px-4 text-xs"
          >
            Clear
          </button>
        )}
      </form>

      {/* Open tasks */}
      {(statusFilter === 'ALL' || statusFilter === 'OPEN') && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            Open tasks{' '}
            <span className="ml-1 text-sm font-normal text-ink-subtle">
              ({combinedMatches.filteredOpen.length})
            </span>
          </h2>

          {loading ? (
            <TicketGridSkeleton count={3} />
          ) : combinedMatches.filteredOpen.length === 0 ? (
            <EmptyState
              icon={<Truck className="h-5 w-5" />}
              title="No open deliveries right now"
              description="As soon as a receiver claims food, a new open delivery task appears on this board."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {combinedMatches.filteredOpen.map((d) => renderDeliveryTicket(d, false))}
            </div>
          )}

          <Pagination
            page={meta.page}
            pages={meta.pages}
            total={meta.total}
            label="deliveries"
            onPageChange={(nextPage) => loadVolunteerData(nextPage)}
          />
        </section>
      )}

      {/* My accepted tasks */}
      {statusFilter !== 'OPEN' && (
        <section className="space-y-4 pt-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-ink">
              My accepted tasks{' '}
              <span className="ml-1 text-sm font-normal text-ink-subtle">
                ({combinedMatches.filteredTracked.length})
              </span>
            </h2>
            <span className="text-xs text-ink-subtle">
              {usingServerMy ? 'Synced from database' : 'Saved locally after accept'}
            </span>
          </div>

          {loading ? (
            <TicketGridSkeleton count={3} />
          ) : combinedMatches.filteredTracked.length === 0 ? (
            <div className="km-card p-6 text-sm text-ink-muted">
              You have not accepted any delivery tasks yet. Click <strong className="text-ink">Accept</strong> on an open task above.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {combinedMatches.filteredTracked.map((d) => renderDeliveryTicket(d, true))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function DeliveriesPage() {
  return (
    <AuthGate
      allowedRoles={['VOLUNTEER', 'ADMIN']}
      roleHint="Volunteers can accept and update deliveries. Admins can create and delete deliveries."
    >
      <DeliveriesContent />
    </AuthGate>
  );
}
