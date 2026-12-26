'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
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
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/EmptyState';
import {
  loadTrackedDeliveries,
  removeTrackedDelivery,
  saveTrackedDelivery,
} from '@/lib/local-deliveries';
import { deliveryProgress, formatDateTime, timeAgo } from '@/lib/utils';
import type { ClaimSummary, Delivery, DeliveryStatus } from '@/types';

function DeliveriesContent() {
  const { user } = useAuth();
  const { showToast } = useToast();

  // Volunteer states
  const [openDeliveries, setOpenDeliveries] = useState<Delivery[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [tracked, setTracked] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Filters matching Image 3
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'ACCEPTED' | 'PICKED_UP' | 'DELIVERED'>('ALL');

  // Manual Admin Create / Delete states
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
        const msg = err instanceof ApiError ? err.message : 'Deliveries load kora jacche na';
        showToast(msg, 'error');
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
    if (isVolunteer) {
      loadVolunteerData(1);
    } else if (isAdmin) {
      loadAdminClaims();
    }
  }, [isVolunteer, isAdmin, loadVolunteerData, loadAdminClaims]);

  const handleAccept = async (delivery: Delivery) => {
    if (!user) return;
    setBusyId(delivery.id);
    try {
      const updated = await api.acceptDelivery(delivery.id);
      const nextTracked = saveTrackedDelivery(user.id, updated);
      setTracked(nextTracked);
      setOpenDeliveries((prev) => prev.filter((item) => item.id !== delivery.id));
      setMeta((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      showToast(`Delivery #${delivery.id} accepted!`, 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Accept kora gelo na';
      showToast(msg, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateStatus = async (delivery: Delivery, nextStatus: 'PICKED_UP' | 'DELIVERED') => {
    if (!user) return;
    setBusyId(delivery.id);
    try {
      const updated = await api.updateDeliveryStatus(delivery.id, nextStatus);
      const nextTracked = saveTrackedDelivery(user.id, updated);
      setTracked(nextTracked);
      showToast(
        nextStatus === 'PICKED_UP'
          ? `Delivery #${delivery.id} marked as PICKED UP.`
          : `Delivery #${delivery.id} DELIVERED! Receiver ekhon review dite parbe.`,
        'success',
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Status update kora gelo na';
      showToast(msg, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericId = Number(claimIdInput);
    if (!Number.isInteger(numericId) || numericId < 1) {
      showToast('Valid claim ID dao (1 ba tar beshi).', 'error');
      return;
    }
    setCreating(true);
    try {
      const created = await api.createDelivery(numericId);
      setAdminCreated((prev) => [created, ...prev]);
      if (user) {
        setTracked(saveTrackedDelivery(user.id, created));
      }
      setClaimIdInput('');
      showToast(`Delivery #${created.id} created for Claim #${numericId}.`, 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Delivery create kora gelo na';
      showToast(msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleAdminDelete = async (id: number) => {
    if (!window.confirm(`Delivery #${id} permanently delete korbe?`)) return;
    setBusyId(id);
    try {
      await api.deleteDelivery(id);
      setAdminCreated((prev) => prev.filter((item) => item.id !== id));
      if (user) {
        setTracked(removeTrackedDelivery(user.id, id));
      }
      showToast(`Delivery #${id} deleted.`, 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Delete kora gelo na';
      showToast(msg, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminDeleteById = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericId = Number(deleteIdInput);
    if (!Number.isInteger(numericId) || numericId < 1) {
      showToast('Valid delivery ID dao.', 'error');
      return;
    }
    setDeletingManual(true);
    await handleAdminDelete(numericId);
    setDeleteIdInput('');
    setDeletingManual(false);
  };

  // Merge for filtered Volunteer display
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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput);
  };

  const handleClear = () => {
    setSearchInput('');
    setSearchQuery('');
    setStatusFilter('ALL');
  };

  const renderDeliveryCard = (d: Delivery, isTrackedCard: boolean) => {
    const pct = deliveryProgress(d.status);
    const busy = busyId === d.id;
    const title = d.claim?.listing?.title || `Delivery #${d.id}`;

    return (
      <div key={`${isTrackedCard ? 't' : 'o'}-${d.id}`} className="km-card-hover flex flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/deliveries/${d.id}`} className="text-base font-bold text-gray-900 hover:text-brand-700">
            {title}
          </Link>
          <DeliveryStatusBadge status={d.status} />
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="km-chip">delivery #{d.id}</span>
          <span className="km-chip">claim #{d.claimId}</span>
          {d.claim?.quantity != null && (
            <span className="km-chip">
              {d.claim.quantity} {d.claim.listing?.unit || 'units'}
            </span>
          )}
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-gray-500">Delivery progress</span>
            <span className="font-semibold text-gray-900">{pct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-brand-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="mt-4 space-y-1.5 text-xs text-gray-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{d.claim?.listing?.pickupAddress || 'Address linked to claim #' + d.claimId}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span>Receiver: {d.claim?.receiver?.name || d.claim?.receiverId || 'Verified receiver'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>
              {d.deliveredAt
                ? `Delivered ${formatDateTime(d.deliveredAt)}`
                : d.pickedAt
                  ? `Picked up ${formatDateTime(d.pickedAt)}`
                  : `Created ${timeAgo(d.createdAt)}`}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
          {!isTrackedCard && d.status === 'OPEN' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAccept(d)}
              className="km-btn-primary flex-1 py-1.5 text-xs"
            >
              <Truck className="h-3.5 w-3.5" />
              {busy ? 'Accepting...' : 'Accept task'}
            </button>
          )}
          {isTrackedCard && d.status === 'ACCEPTED' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleUpdateStatus(d, 'PICKED_UP')}
              className="km-btn-primary flex-1 py-1.5 text-xs"
            >
              <PackageCheck className="h-3.5 w-3.5" />
              {busy ? 'Updating...' : 'Mark Picked Up'}
            </button>
          )}
          {isTrackedCard && d.status === 'PICKED_UP' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleUpdateStatus(d, 'DELIVERED')}
              className="km-btn-primary flex-1 py-1.5 text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {busy ? 'Updating...' : 'Mark Delivered'}
            </button>
          )}
          {isTrackedCard && d.status === 'DELIVERED' && (
            <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Completed
            </span>
          )}
          <Link href={`/deliveries/${d.id}`} className="km-btn-outline py-1.5 text-xs">
            Details
          </Link>
        </div>
      </div>
    );
  };

  if (isAdmin) {
    const adminList = [...adminCreated, ...tracked.filter((t) => !adminCreated.some((a) => a.id === t.id))];
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Deliveries Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Admin hishebe claim er jonno manual delivery create ba delete koro.
          </p>
        </div>

        {/* Add bar styled exactly like Image 1 Categories input + Add button */}
        <form onSubmit={handleAdminCreate} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            {claims.length > 0 ? (
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  value={claimIdInput}
                  onChange={(e) => setClaimIdInput(e.target.value)}
                  placeholder="Enter Claim ID (e.g. 1)"
                  className="km-input"
                />
                <select
                  className="km-select max-w-[210px]"
                  value=""
                  onChange={(e) => e.target.value && setClaimIdInput(e.target.value)}
                >
                  <option value="">Pick claim...</option>
                  {claims.map((c) => (
                    <option key={c.id} value={c.id}>
                      Claim #{c.id} ({c.status})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <input
                type="number"
                min={1}
                required
                value={claimIdInput}
                onChange={(e) => setClaimIdInput(e.target.value)}
                placeholder="Enter Claim ID (e.g. 1)"
                className="km-input"
              />
            )}
          </div>
          <button type="submit" disabled={creating} className="km-btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            {creating ? 'Creating...' : 'Create Delivery'}
          </button>
        </form>

        {/* Manual delete by ID */}
        <form onSubmit={handleAdminDeleteById} className="km-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <span className="text-sm font-medium text-gray-700">Delete existing delivery by ID:</span>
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
            <Trash2 className="h-4 w-4" />
            {deletingManual ? 'Deleting...' : 'Delete'}
          </button>
        </form>

        {/* Clean list card styled exactly like Image 1 Categories list */}
        <div className="km-card divide-y divide-gray-100">
          {adminList.length === 0 ? (
            <div className="p-6 text-sm text-gray-500">
              Ekhono ei session e kono delivery create koro nai. Uporer form diye{' '}
              <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs">POST /deliveries</code>{' '}
              run koro.
            </div>
          ) : (
            adminList.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="km-chip">delivery #{d.id}</span>
                  <span className="km-chip">claim #{d.claimId}</span>
                  <DeliveryStatusBadge status={d.status} />
                  <span className="text-xs text-gray-400">{formatDateTime(d.createdAt)}</span>
                </div>
                <div className="flex items-center gap-4 text-sm font-medium">
                  <Link href={`/deliveries/${d.id}`} className="text-brand-600 hover:underline">
                    View
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === d.id}
                    onClick={() => handleAdminDelete(d.id)}
                    className="text-red-700 hover:underline disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Volunteer view (matching Image 3 Food Listings!)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Deliveries</h1>
          <p className="mt-1 text-sm text-gray-500">
            Open task khuje nao, accept koro, ar pickup/delivery status update koro.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadVolunteerData(meta.page)}
          disabled={loading}
          className="km-btn-primary"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filter toolbar matching Image 3 */}
      <form
        onSubmit={handleSearch}
        className="km-card flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Area, listing, receiver ba delivery ID diye khujo..."
            className="km-input pl-9"
          />
        </div>
        <button type="submit" className="km-btn-dark shrink-0">
          Search
        </button>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | DeliveryStatus)}
          className="km-select"
        >
          <option value="ALL">All status</option>
          <option value="OPEN">Open</option>
          <option value="ACCEPTED">Accepted (mine)</option>
          <option value="PICKED_UP">Picked Up (mine)</option>
          <option value="DELIVERED">Delivered (mine)</option>
        </select>
        <button
          type="button"
          onClick={handleClear}
          className="px-2 py-1.5 text-sm font-medium text-gray-400 hover:text-gray-700"
        >
          Clear
        </button>
      </form>

      {/* Open deliveries section */}
      {(statusFilter === 'ALL' || statusFilter === 'OPEN') && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">
              Open Tasks{' '}
              <span className="ml-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                {combinedMatches.filteredOpen.length}
              </span>
            </h2>
          </div>

          {loading ? (
            <div className="km-card p-8 text-center text-sm text-gray-500">Open deliveries load hocche...</div>
          ) : combinedMatches.filteredOpen.length === 0 ? (
            <EmptyState
              icon={<Truck className="h-5 w-5" />}
              title="Kono open delivery pawa jayni"
              description="Notun food claim create hole automatically ekhane OPEN delivery chole ashbe."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {combinedMatches.filteredOpen.map((d) => renderDeliveryCard(d, false))}
            </div>
          )}

          <Pagination
            page={meta.page}
            pages={meta.pages}
            total={meta.total}
            onPageChange={(nextPage) => loadVolunteerData(nextPage)}
          />
        </section>
      )}

      {/* My accepted / tracked deliveries */}
      {statusFilter !== 'OPEN' && (
        <section className="pt-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-gray-900">
              My Accepted Tasks{' '}
              <span className="ml-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                {combinedMatches.filteredTracked.length}
              </span>
            </h2>
            <span className="text-xs text-gray-400">
              Saved locally after accept (backend e GET /deliveries/my endpoint nai)
            </span>
          </div>

          {combinedMatches.filteredTracked.length === 0 ? (
            <div className="km-card p-6 text-sm text-gray-500">
              Tumi ekhono kono delivery accept koro nai. Uporer open task theke{' '}
              <strong className="text-gray-700">Accept task</strong> click korle ekhane show korbe.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {combinedMatches.filteredTracked.map((d) => renderDeliveryCard(d, true))}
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
      roleHint="Volunteer open deliveries accept/update korte parbe, ar Admin delivery create/delete korte parbe."
    >
      <DeliveriesContent />
    </AuthGate>
  );
}
