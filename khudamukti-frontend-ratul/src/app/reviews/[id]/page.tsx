'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { ConfirmModal } from '@/components/ConfirmModal';
import { StarRating } from '@/components/StarRating';
import { StatusBadge } from '@/components/StatusBadge';
import { RingGauge } from '@/components/RingGauge';
import { SegmentedBar } from '@/components/SegmentedBar';
import { DetailSkeleton } from '@/components/Skeletons';
import { formatDateTime } from '@/lib/utils';
import type { Review } from '@/types';

function ReviewDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const reviewId = Number(params.id);
  const [review, setReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!Number.isInteger(reviewId)) {
      setLoading(false);
      return;
    }
    api
      .getReview(reviewId)
      .then((data) => {
        setReview(data);
        setEditRating(data.rating);
        setEditComment(data.comment || '');
      })
      .catch((err) => {
        showToast(err instanceof ApiError ? err.message : 'Review not found', 'error');
      })
      .finally(() => setLoading(false));
  }, [reviewId, showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!review) return;
    setSaving(true);
    try {
      const updated = await api.updateReview(review.id, {
        rating: editRating,
        comment: editComment.trim() || undefined,
      });
      setReview(updated);
      setShowEdit(false);
      showToast('Review updated.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!review) return;
    setDeleting(true);
    try {
      await api.deleteReview(review.id);
      showToast(`Review #${review.id} deleted.`, 'success');
      router.push('/reviews');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Delete failed', 'error');
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) return <DetailSkeleton />;

  if (!review) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10 sm:px-6">
        <Link href="/reviews" className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest-900">
          <ArrowLeft className="h-3.5 w-3.5" />
          All reviews
        </Link>
        <div className="km-card p-10 text-center text-sm text-ink-muted">Review #{params.id} not found.</div>
      </div>
    );
  }

  const isOwner = user && String(user.id) === String(review.receiverId);
  const canEdit = Boolean(isOwner && user?.role === 'RECEIVER');
  const canDelete = Boolean(isOwner || user?.role === 'ADMIN');
  const tone = review.rating >= 4 ? 'green' : review.rating === 3 ? 'amber' : 'red';

  const rows: Array<[string, string]> = [
    ['Reviewer', review.receiver?.name || review.receiverId],
    ['Donor', `${review.donor?.name || 'Donor'} (${review.donorId})`],
    ['Claim reference', `Claim #${review.claimId}`],
    ['Posted', formatDateTime(review.createdAt)],
    ['Last updated', formatDateTime(review.updatedAt)],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <Link
        href="/reviews"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-forest-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All reviews
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <StatusBadge label={`${review.rating} of 5 stars`} variant={tone} />

          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-forest-900 sm:text-4xl">
            {review.donor?.name || `Donor ${review.donorId}`}
          </h1>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="km-chip">review #{review.id}</span>
            <span className="km-chip">claim #{review.claimId}</span>
          </div>

          <div className="mt-5">
            <StarRating value={review.rating} size="md" />
          </div>

          <p className="mt-4 text-sm leading-relaxed text-ink">
            {review.comment || 'No written comment provided.'}
          </p>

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
              value={review.rating}
              max={5}
              label={`${review.rating}.0`}
              tone="amber"
              size={88}
              strokeWidth={7}
              dark
            />
            <div>
              <p className="text-xs text-forest-200">Rating</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-white">
                {review.rating >= 4 ? 'Great donor' : review.rating === 3 ? 'Satisfactory' : 'Needs care'}
              </p>
            </div>
          </div>

          <div className="mt-7">
            <p className="text-xs text-forest-200">Score</p>
            <p className="mt-1 font-display text-3xl font-extrabold text-white">
              {review.rating} <span className="text-base font-normal text-forest-200">of 5 stars</span>
            </p>
            <SegmentedBar value={review.rating} max={5} segments={5} tone="amber" dark className="mt-3.5" />
          </div>

          {(canEdit || canDelete) && (
            <div className="mt-7 flex flex-col gap-3">
              {canEdit && (
                <button type="button" onClick={() => setShowEdit(true)} className="km-btn-amber w-full py-3">
                  Edit review
                </button>
              )}
              {canDelete && (
                <button type="button" onClick={() => setShowDeleteModal(true)} className="km-btn-outline-dark w-full py-3">
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleSave} className="km-card w-full max-w-md space-y-4 p-6 shadow-ticket-hover">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-forest-900">Edit review #{review.id}</h2>
              <button type="button" onClick={() => setShowEdit(false)} className="text-ink-subtle hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Rating
              </label>
              <StarRating value={editRating} onChange={setEditRating} size="lg" />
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
              <button type="button" onClick={() => setShowEdit(false)} className="km-btn-outline">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="km-btn-amber">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={showDeleteModal}
        title={`Delete review #${review.id}?`}
        description="This permanently removes the donor review from the board."
        confirmLabel="Delete review"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}

export default function ReviewDetailPage() {
  return (
    <AuthGate>
      <ReviewDetailContent />
    </AuthGate>
  );
}
