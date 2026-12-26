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
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { DeliveryStatusBadge } from '@/components/StatusBadge';
import { RingGauge, type RingTone } from '@/components/RingGauge';
import { SegmentedBar } from '@/components/SegmentedBar';
import { TicketCard } from '@/components/TicketCard';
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
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'ACCEPTED' | 'PICKED_UP' | 'DELIVERED'>('ALL');

  // Admin create / delete states
  const [claimIdInput, setClaimIdInput] = useState('');
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [creating, setCreating] = useState(false);
  const [adminCreated, setAdminCreated] = useState<Delivery[]>([]);
  const [deleteIdInput, setDeleteIdInput] = useState('');
  const [deletingManual, setDeletingManual] = useState(false);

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
        setTracked(loadTrackedDeliveries(user.id));
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Could not load deliveries', 'error');
      } finally {
        setLoading(false);
      }
    },
    [user, isVolunteer, showToast],
  );

  const loadAdminClaims = useCallback(async () => {
    if (!user || !isAdmin) return;
    setTracked(loadTrackedDeliveries(user.id));
    try {
      const res = await api.getClaims(1, 50);
      setClaims(res.items);
    } catch {
      // optional helper dropdown
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (isVolunteer) loadVolunteerData(1);
    else if (isAdmin) loadAdminClaims();
  }, [isVolunteer, isAdmin, loadVolunteerData, loadAdminClaims]);

  const handleAccept = async (delivery: Delivery) => {
    if (!user) return;
    setBusyId(delivery.id);
    try {
      const updated = await api.acceptDelivery(delivery.id);
      setTracked(saveTrackedDelivery(user.id, updated));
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
      setTracked(saveTrackedDelivery(user.id, updated));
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
      setAdminCreated((prev) => [created, ...prev]);
      if (user) setTracked(saveTrackedDelivery(user.id, created));
      setClaimIdInput('');
      showToast(`Delivery #${created.id} created for Claim #${numericId}.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to create delivery', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleAdminDelete = async (id: number) => {
    if (!window.confirm(`Permanently delete Delivery #${id}?`)) return;
    setBusyId(id);
    try {
      await api.deleteDelivery(id);
      setAdminCreated((prev) => prev.filter((item) => item.id !== id));
      if (user) setTracked(removeTrackedDelivery(user.id, id));
      showToast(`Delivery #${id} deleted.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to delete delivery', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminDeleteById = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericId = Number(deleteIdInput);
    if (!Number.isInteger(numericId) || numericId < 1) {
      showToast('Enter a valid Delivery ID.', 'error');
      return;
    }
    setDeletingManual(true);
    await handleAdminDelete(numericId);
    setDeleteIdInput('');
    setDeletingManual(false);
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

  // ADMIN VIEW
  if (isAdmin) {
    const adminList = [...adminCreated, ...tracked.filter((t) => !adminCreated.some((a) => a.id === t.id))];
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-forest-900 sm:text-4xl">
            Deliveries board
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Create or remove manual delivery tasks for existing claims.
          </p>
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

        {/* Delete by ID */}
        <form onSubmit={handleAdminDeleteById} className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <span className="text-xs font-medium text-ink-muted">Delete delivery by ID:</span>
          <input
            type="number"
            min={1}
            required
            value={deleteIdInput}
            onChange={(e) => setDeleteIdInput(e.target.value)}
            placeholder="Delivery ID"
            className="km-input sm:max-w-[180px]"
          />
          <button type="submit" disabled={deletingManual} className="km-btn-danger-outline shrink-0">
            <Trash2 className="h-3.5 w-3.5" />
            {deletingManual ? 'Deleting...' : 'Delete'}
          </button>
        </form>

        {adminList.length === 0 ? (
          <EmptyState
            icon={<Truck className="h-5 w-5" />}
            title="No session deliveries yet"
            description="Create a delivery using POST /deliveries above and it will appear here as a ticket card."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {adminList.map((d) => (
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
                      className="font-display text-[15px] font-bold text-ink hover:text-forest-700"
                    >
                      Claim #{d.claimId}
                    </Link>
                    <DeliveryStatusBadge status={d.status} />
                  </div>
                  <p className="mt-1 text-xs text-ink-subtle">{formatDateTime(d.createdAt)}</p>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <Link href={`/deliveries/${d.id}`} className="km-btn-outline flex-1 py-1.5 text-xs">
                    View
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === d.id}
                    onClick={() => handleAdminDelete(d.id)}
                    className="km-btn-danger-outline px-3.5 py-1.5 text-xs"
                  >
                    Delete
                  </button>
                </div>
              </TicketCard>
            ))}
          </div>
        )}
      </div>
    );
  }

  // VOLUNTEER VIEW (matching Image 2 "Food on the board")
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

      {/* Status pill tabs matching Image 2 */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key as 'ALL' | DeliveryStatus)}
            className={cn(statusFilter === tab.key ? 'km-tab-active' : 'km-tab')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Pill search bar matching Image 2 */}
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

      {/* Open tasks grid */}
      {(statusFilter === 'ALL' || statusFilter === 'OPEN') && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            Open tasks{' '}
            <span className="ml-1 text-sm font-normal text-ink-subtle">
              ({combinedMatches.filteredOpen.length})
            </span>
          </h2>

          {loading ? (
            <div className="km-card p-10 text-center text-sm text-ink-muted">Loading open deliveries...</div>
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

      {/* Accepted / tracked tasks grid */}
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
              Saved locally after accept (no GET /deliveries/my endpoint yet)
            </span>
          </div>

          {combinedMatches.filteredTracked.length === 0 ? (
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
