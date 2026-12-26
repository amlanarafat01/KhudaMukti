'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, MessageSquareHeart, User, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { StarRating } from '@/components/StarRating';
import { StatusBadge } from '@/components/StatusBadge';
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
        showToast(err instanceof ApiError ? err.message : 'Review pawa jayni', 'error');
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
      showToast('Review updated!', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!review) return;
    if (!window.confirm(`Review #${review.id} delete korbe?`)) return;
    try {
      await api.deleteReview(review.id);
      showToast(`Review #${review.id} deleted.`, 'success');
      router.push('/reviews');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Delete failed', 'error');
    }
  };

  if (loading) {
    return <div className="km-card p-10 text-center text-sm text-gray-500">Review load hocche...</div>;
  }

  if (!review) {
    return (
      <div className="space-y-4">
        <Link href="/reviews" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Back to reviews
        </Link>
        <div className="km-card p-8 text-center text-sm text-gray-500">Review #{params.id} pawa jayni.</div>
      </div>
    );
  }

  const isOwner = user && String(user.id) === String(review.receiverId);
  const canEdit = Boolean(isOwner && user?.role === 'RECEIVER');
  const canDelete = Boolean(isOwner || user?.role === 'ADMIN');

  return (
    <div className="space-y-5">
      <Link href="/reviews" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
        <ArrowLeft className="h-4 w-4" />
        Back to reviews
      </Link>

      {/* 2-column detail layout matching Image 4 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="km-card p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">
              {review.donor?.name || `Donor ${review.donorId}`}
            </h1>
            <StatusBadge
              label={`${review.rating} / 5 stars`}
              variant={review.rating >= 4 ? 'green' : review.rating === 3 ? 'amber' : 'red'}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="km-chip">review #{review.id}</span>
            <span className="km-chip">claim #{review.claimId}</span>
          </div>

          <div className="mt-4">
            <StarRating value={review.rating} size="md" />
          </div>

          <p className="mt-4 text-sm leading-relaxed text-gray-700">
            {review.comment || 'No written comment provided.'}
          </p>

          <div className="mt-5 space-y-2 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-gray-400" />
              <span>Reviewer: {review.receiver?.name || review.receiverId}</span>
            </div>
            <div className="flex items-center gap-2">
              <MessageSquareHeart className="h-4 w-4 text-gray-400" />
              <span>Donor ID: {review.donorId}</span>
            </div>
          </div>

          <p className="mt-5 text-xs text-gray-400">
            Created {formatDateTime(review.createdAt)} · Updated {formatDateTime(review.updatedAt)}
          </p>
        </div>

        {/* Right card matching Image 4 */}
        <div className="km-card h-fit p-6">
          <p className="text-sm text-gray-500">Donor rating</p>
          <p className="mt-1 text-3xl font-bold text-brand-600">
            {review.rating} <span className="text-base font-normal text-gray-500">/ 5</span>
          </p>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-brand-500 transition-all"
              style={{ width: `${(review.rating / 5) * 100}%` }}
            />
          </div>

          {(canEdit || canDelete) && (
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {canEdit ? (
                <button type="button" onClick={() => setShowEdit(true)} className="km-btn-primary w-full">
                  Edit
                </button>
              ) : (
                <div />
              )}
              {canDelete && (
                <button type="button" onClick={handleDelete} className="km-btn-danger-outline w-full">
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={handleSave} className="km-card w-full max-w-md space-y-4 p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Edit Review #{review.id}</h2>
              <button type="button" onClick={() => setShowEdit(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Rating</label>
              <StarRating value={editRating} onChange={setEditRating} size="lg" />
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
              <button type="button" onClick={() => setShowEdit(false)} className="km-btn-outline">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="km-btn-primary">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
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
