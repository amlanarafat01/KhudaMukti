'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageSquareHeart, Plus, Search, Star, User, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { ConfirmModal } from '@/components/ConfirmModal';
import { StarRating } from '@/components/StarRating';
import { StatusBadge } from '@/components/StatusBadge';
import { RingGauge, type RingTone } from '@/components/RingGauge';
import { SegmentedBar } from '@/components/SegmentedBar';
import { TicketCard } from '@/components/TicketCard';
import { TicketGridSkeleton } from '@/components/Skeletons';
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/EmptyState';
import { cn, timeAgo } from '@/lib/utils';
import type { ClaimSummary, Review, ReviewSummary } from '@/types';

const RATING_TABS = [
  { key: 'ALL', label: 'All' },
  { key: '5', label: '5 stars' },
  { key: '4', label: '4 stars' },
  { key: '3', label: '3 stars' },
  { key: 'LOW', label: '1–2 stars' },
];

function ratingTone(rating: number): RingTone {
  if (rating >= 4) return 'green';
  if (rating === 3) return 'amber';
  return 'red';
}

function buildLocalSummary(items: Review[]): ReviewSummary {
  const dist: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const r of items) {
    const s = Math.max(1, Math.min(5, Number(r.rating) || 0)) as 1 | 2 | 3 | 4 | 5;
    dist[s] += 1;
    sum += s;
  }
  return {
    total: items.length,
    averageRating: items.length > 0 ? Math.round((sum / items.length) * 100) / 100 : 0,
    distribution: dist,
  };
}

function ReviewsContent() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<string>('ALL');

  const [showCreate, setShowCreate] = useState(false);
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [claimId, setClaimId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<Review | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isReceiver = user?.role === 'RECEIVER';
  const isAdmin = user?.role === 'ADMIN';

  const loadSummary = useCallback(async (fallbackItems: Review[] = []) => {
    try {
      const s = await api.getReviewsSummary();
      setSummary(s);
    } catch {
      if (fallbackItems.length > 0) setSummary(buildLocalSummary(fallbackItems));
    }
  }, []);

  const loadReviews = useCallback(
    async (page = 1, activeRating = ratingFilter, activeSearch = searchQuery) => {
      setLoading(true);
      const filters: { rating?: number; maxRating?: number; search?: string } = {};
      if (activeRating === 'LOW') filters.maxRating = 2;
      else if (activeRating !== 'ALL') filters.rating = Number(activeRating);
      if (activeSearch.trim()) filters.search = activeSearch.trim();

      try {
        const res = await api.getReviews(page, 20, filters);
        setReviews(res.items);
        setMeta(res.meta);
        loadSummary(res.items);
      } catch {
        // Fallback if backend does not support new query params
        try {
          const plain = await api.getReviews(page, 20);
          setReviews(plain.items);
          setMeta(plain.meta);
          setSummary(buildLocalSummary(plain.items));
        } catch (err) {
          showToast(err instanceof ApiError ? err.message : 'Could not load reviews', 'error');
        }
      } finally {
        setLoading(false);
      }
    },
    [ratingFilter, searchQuery, showToast, loadSummary],
  );

  useEffect(() => {
    loadReviews(1, ratingFilter, searchQuery);
  }, [ratingFilter, searchQuery, loadReviews]);

  useEffect(() => {
    if (!isReceiver) return;
    api
      .getClaims(1, 50)
      .then((res) => setClaims(res.items))
      .catch(() => {});
  }, [isReceiver]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericClaimId = Number(claimId);
    if (!Number.isInteger(numericClaimId) || numericClaimId < 1) {
      showToast('Enter a valid Claim ID.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.createReview({
        claimId: numericClaimId,
        rating,
        comment: comment.trim() || undefined,
      });
      showToast('Review published.', 'success');
      setShowCreate(false);
      setClaimId('');
      setRating(5);
      setComment('');
      loadReviews(1, ratingFilter, searchQuery);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to submit review', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (review: Review) => {
    setEditingReview(review);
    setEditRating(review.rating);
    setEditComment(review.comment || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview) return;
    setSavingEdit(true);
    try {
      const updated = await api.updateReview(editingReview.id, {
        rating: editRating,
        comment: editComment.trim() || undefined,
      });
      setReviews((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setEditingReview(null);
      loadSummary();
      showToast(`Review #${updated.id} updated.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Update failed', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.deleteReview(pendingDelete.id);
      setReviews((prev) => prev.filter((r) => r.id !== pendingDelete.id));
      setMeta((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      loadSummary();
      showToast(`Review #${pendingDelete.id} deleted.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Delete failed', 'error');
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const distTotal = summary?.total ?? 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-forest-900 sm:text-4xl">
            Donor reviews
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Feedback left by receivers after a delivery completes.
          </p>
        </div>
        {isReceiver && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="km-btn-forest"
          >
            {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showCreate ? 'Close form' : 'Add review'}
          </button>
        )}
      </div>

      {/* Rating Summary Strip (dark forest + amber distribution bars) */}
      {summary && summary.total > 0 && (
        <section className="grid grid-cols-1 gap-6 rounded-3xl bg-forest-900 p-6 text-white shadow-ticket md:grid-cols-12 md:items-center sm:p-7">
          <div className="flex items-center gap-5 md:col-span-4">
            <RingGauge
              value={summary.averageRating}
              max={5}
              label={summary.averageRating.toFixed(1)}
              tone="amber"
              size={84}
              strokeWidth={7}
              dark
            />
            <div>
              <p className="text-xs text-forest-200">Community average</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-white">
                {summary.averageRating.toFixed(1)}{' '}
                <span className="text-sm font-normal text-forest-200">/ 5</span>
              </p>
              <p className="mt-1 text-xs text-forest-200">
                {summary.total} {summary.total === 1 ? 'review' : 'reviews'} total
              </p>
            </div>
          </div>

          <div className="space-y-2 md:col-span-8">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = Number(summary.distribution[star] ?? 0);
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingFilter(star <= 2 ? 'LOW' : String(star))}
                  className="flex w-full items-center gap-3 rounded-full px-2 py-0.5 text-left text-xs transition-colors hover:bg-white/10"
                >
                  <span className="flex w-10 shrink-0 items-center gap-1 font-semibold text-forest-100">
                    {star}
                    <Star className="h-3 w-3 fill-amberx-500 text-amberx-500" />
                  </span>
                  <SegmentedBar
                    value={count}
                    max={Math.max(1, distTotal)}
                    segments={10}
                    tone="amber"
                    dark
                    className="flex-1"
                  />
                  <span className="w-8 shrink-0 text-right font-mono text-forest-200">{count}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Create form */}
      {showCreate && isReceiver && (
        <form onSubmit={handleCreate} className="km-card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold text-ink">Write a donor review</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Claim ID
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  value={claimId}
                  onChange={(e) => setClaimId(e.target.value)}
                  placeholder="e.g. 1"
                  className="km-input flex-1"
                />
                {claims.length > 0 && (
                  <select
                    value=""
                    onChange={(e) => e.target.value && setClaimId(e.target.value)}
                    className="km-select max-w-[160px]"
                  >
                    <option value="">Pick claim</option>
                    {claims.map((c) => (
                      <option key={c.id} value={c.id}>
                        #{c.id} ({c.status})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <p className="mt-1 text-xs text-ink-subtle">Only delivered claims can be reviewed.</p>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Rating
              </label>
              <div className="flex h-[42px] items-center gap-3">
                <StarRating value={rating} onChange={setRating} size="lg" />
                <span className="font-display text-sm font-bold text-forest-900">{rating} / 5</span>
              </div>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Comment (optional)
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the food quality, packaging and pickup timing?"
              className="km-textarea"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="km-btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="km-btn-amber">
              {submitting ? 'Publishing...' : 'Submit review'}
            </button>
          </div>
        </form>
      )}

      {/* Rating tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {RATING_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setRatingFilter(tab.key)}
            className={cn(ratingFilter === tab.key ? 'km-tab-active' : 'km-tab')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search bar */}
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
            placeholder="Search by donor, receiver, claim ID or comment..."
            className="km-input pl-10"
          />
        </div>
        <button type="submit" className="km-btn-forest shrink-0 px-6">
          Search
        </button>
        {(searchQuery || searchInput || ratingFilter !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setSearchQuery('');
              setRatingFilter('ALL');
            }}
            className="km-btn-outline shrink-0 px-4 text-xs"
          >
            Clear
          </button>
        )}
      </form>

      {/* Review ticket grid */}
      {loading ? (
        <TicketGridSkeleton count={6} />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquareHeart className="h-5 w-5" />}
          title="No reviews found"
          description={
            isReceiver
              ? 'Have a delivered claim? Click Add review to share your feedback.'
              : 'No donor reviews match your filters yet.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => {
            const isOwner = user && String(user.id) === String(r.receiverId);
            const canEdit = isOwner && isReceiver;
            const canDelete = isOwner || isAdmin;
            const tone = ratingTone(r.rating);

            return (
              <TicketCard
                key={r.id}
                stub={
                  <RingGauge
                    value={r.rating}
                    max={5}
                    label={`${r.rating}.0`}
                    sublabel="stars"
                    tone={tone}
                  />
                }
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/reviews/${r.id}`}
                      className="line-clamp-1 font-display text-[15px] font-bold text-ink hover:text-forest-700"
                    >
                      {r.donor?.name || `Donor ${r.donorId}`}
                    </Link>
                    <StatusBadge label={`${r.rating}/5`} variant={tone} />
                  </div>
                  <p className="mt-0.5 text-xs text-ink-subtle">claim #{r.claimId}</p>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
                    <User className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
                    <span className="truncate">
                      {r.receiver?.name || r.receiverId} · {timeAgo(r.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink">
                    {r.comment || 'No written comment.'}
                  </p>
                </div>

                <div className="mt-3.5">
                  <SegmentedBar value={r.rating} max={5} segments={5} tone={tone} />
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs font-medium">
                    <Link href={`/reviews/${r.id}`} className="text-ink-muted hover:text-forest-900">
                      Details
                    </Link>
                    <div className="flex items-center gap-3">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="text-forest-700 hover:underline"
                        >
                          Edit
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setPendingDelete(r)}
                          className="text-brick-600 hover:underline"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </TicketCard>
            );
          })}
        </div>
      )}

      <Pagination
        page={meta.page}
        pages={meta.pages}
        total={meta.total}
        label="reviews"
        onPageChange={(p) => loadReviews(p, ratingFilter, searchQuery)}
      />

      {/* Edit Modal */}
      {editingReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleSaveEdit} className="km-card w-full max-w-md space-y-4 p-6 shadow-ticket-hover">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-forest-900">
                Edit review #{editingReview.id}
              </h2>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                className="text-ink-subtle hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Rating
              </label>
              <div className="flex items-center gap-3">
                <StarRating value={editRating} onChange={setEditRating} size="lg" />
                <span className="font-display text-sm font-bold text-forest-900">{editRating} / 5</span>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Comment
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={editComment}
                onChange={(e) => setEditComment(e.target.value)}
                className="km-textarea"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingReview(null)} className="km-btn-outline">
                Cancel
              </button>
              <button type="submit" disabled={savingEdit} className="km-btn-amber">
                {savingEdit ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={pendingDelete !== null}
        title={pendingDelete ? `Delete review #${pendingDelete.id}?` : 'Delete review?'}
        description="This permanently removes the donor review from the board."
        confirmLabel="Delete review"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export default function ReviewsPage() {
  return (
    <AuthGate roleHint="Sign in to browse donor reviews. Receivers can post, edit and delete their own reviews.">
      <ReviewsContent />
    </AuthGate>
  );
}
