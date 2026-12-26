'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { MessageSquareHeart, Plus, Search, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { StarRating } from '@/components/StarRating';
import { StatusBadge } from '@/components/StatusBadge';
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/EmptyState';
import { timeAgo } from '@/lib/utils';
import type { ClaimSummary, Review } from '@/types';

function ReviewsContent() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [loading, setLoading] = useState(false);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<string>('ALL');

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [claimId, setClaimId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Inline Edit
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const isReceiver = user?.role === 'RECEIVER';
  const isAdmin = user?.role === 'ADMIN';

  const loadReviews = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await api.getReviews(page, 20);
        setReviews(res.items);
        setMeta(res.meta);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Reviews load kora jacche na', 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    loadReviews(1);
  }, [loadReviews]);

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
      showToast('Valid Claim ID dao.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.createReview({
        claimId: numericClaimId,
        rating,
        comment: comment.trim() || undefined,
      });
      showToast('Review successfully submitted!', 'success');
      setShowCreate(false);
      setClaimId('');
      setRating(5);
      setComment('');
      loadReviews(1);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Review submit kora gelo na', 'error');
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
      showToast(`Review #${updated.id} updated!`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Update failed', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (review: Review) => {
    if (!window.confirm(`Review #${review.id} delete korbe?`)) return;
    try {
      await api.deleteReview(review.id);
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      setMeta((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      showToast(`Review #${review.id} deleted.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Delete failed', 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter((r) => {
      if (ratingFilter !== 'ALL' && r.rating !== Number(ratingFilter)) return false;
      if (!q) return true;
      return (
        String(r.claimId).includes(q) ||
        (r.comment || '').toLowerCase().includes(q) ||
        (r.donor?.name || r.donorId || '').toLowerCase().includes(q) ||
        (r.receiver?.name || r.receiverId || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, searchQuery, ratingFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Donor Reviews</h1>
          <p className="mt-1 text-sm text-gray-500">
            Delivery complete hole receiver donor ke rating o comment ekhan theke manage kore.
          </p>
        </div>
        {isReceiver && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="km-btn-primary"
          >
            {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showCreate ? 'Close form' : 'Add Review'}
          </button>
        )}
      </div>

      {/* Create Review Panel */}
      {showCreate && isReceiver && (
        <form onSubmit={handleCreate} className="km-card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">Write a review for a delivered claim</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Claim ID</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  value={claimId}
                  onChange={(e) => setClaimId(e.target.value)}
                  placeholder="e.g. 1"
                  className="km-input"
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
              <p className="mt-1 text-xs text-gray-400">Sudhu DELIVERED claim ei review kora jabe.</p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Rating</label>
              <div className="flex h-[38px] items-center gap-3">
                <StarRating value={rating} onChange={setRating} size="lg" />
                <span className="text-sm font-semibold text-gray-700">{rating} / 5</span>
              </div>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Comment (optional)</label>
            <textarea
              rows={3}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Khabar er quality ar packaging kemon chilo?"
              className="km-input"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="km-btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="km-btn-primary">
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      )}

      {/* Search / Filter toolbar matching Image 3 */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearchQuery(searchInput);
        }}
        className="km-card flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Donor, receiver, claim ID ba comment diye khujo..."
            className="km-input pl-9"
          />
        </div>
        <button type="submit" className="km-btn-dark shrink-0">
          Search
        </button>
        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="km-select"
        >
          <option value="ALL">All ratings</option>
          <option value="5">5 stars</option>
          <option value="4">4 stars</option>
          <option value="3">3 stars</option>
          <option value="2">2 stars</option>
          <option value="1">1 star</option>
        </select>
        <button
          type="button"
          onClick={() => {
            setSearchInput('');
            setSearchQuery('');
            setRatingFilter('ALL');
          }}
          className="px-2 py-1.5 text-sm font-medium text-gray-400 hover:text-gray-700"
        >
          Clear
        </button>
      </form>

      {/* Edit Modal */}
      {editingReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={handleSaveEdit} className="km-card w-full max-w-md space-y-4 p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Edit Review #{editingReview.id}</h2>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Rating</label>
              <div className="flex items-center gap-3">
                <StarRating value={editRating} onChange={setEditRating} size="lg" />
                <span className="text-sm font-semibold text-gray-700">{editRating} / 5</span>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Comment</label>
              <textarea
                rows={3}
                maxLength={2000}
                value={editComment}
                onChange={(e) => setEditComment(e.target.value)}
                className="km-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingReview(null)} className="km-btn-outline">
                Cancel
              </button>
              <button type="submit" disabled={savingEdit} className="km-btn-primary">
                {savingEdit ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review cards grid */}
      {loading ? (
        <div className="km-card p-8 text-center text-sm text-gray-500">Reviews load hocche...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<MessageSquareHeart className="h-5 w-5" />}
          title="Kono review pawa jayni"
          description={
            isReceiver
              ? 'Tomar delivered claim thakle "Add Review" click kore prothom review dao.'
              : 'Ekhono kono donor review post kora hoyni.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((r) => {
            const isOwner = user && String(user.id) === String(r.receiverId);
            const canEdit = isOwner && isReceiver;
            const canDelete = isOwner || isAdmin;

            return (
              <div key={r.id} className="km-card-hover flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/reviews/${r.id}`} className="text-base font-bold text-gray-900 hover:text-brand-700">
                    {r.donor?.name || `Donor ${r.donorId}`}
                  </Link>
                  <StatusBadge
                    label={`${r.rating} / 5`}
                    variant={r.rating >= 4 ? 'green' : r.rating === 3 ? 'amber' : 'red'}
                  />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="km-chip">claim #{r.claimId}</span>
                  <span className="km-chip">by {r.receiver?.name || r.receiverId}</span>
                </div>

                <div className="mt-3">
                  <StarRating value={r.rating} size="sm" />
                </div>

                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-gray-700">
                  {r.comment || 'No comment written.'}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs">
                  <span className="text-gray-400">{timeAgo(r.createdAt)}</span>
                  <div className="flex items-center gap-3 font-medium">
                    <Link href={`/reviews/${r.id}`} className="text-gray-600 hover:text-brand-700">
                      View
                    </Link>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="text-brand-600 hover:underline"
                      >
                        Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        className="text-red-700 hover:underline"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPageChange={loadReviews} />
    </div>
  );
}

export default function ReviewsPage() {
  return (
    <AuthGate roleHint="Reviews dekhte login koro. Receiver review post/edit/delete ar Admin moderate korte parbe.">
      <ReviewsContent />
    </AuthGate>
  );
}
