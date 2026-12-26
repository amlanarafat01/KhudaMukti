'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ClipboardList,
  Clock,
  MapPin,
  MessageSquareHeart,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { loadTrackedDeliveries } from '@/lib/local-deliveries';
import { DeliveryStatusBadge, AuditActionBadge } from '@/components/StatusBadge';
import { StarRating } from '@/components/StarRating';
import { deliveryProgress, timeAgo } from '@/lib/utils';
import type { AuditLog, Delivery, Review } from '@/types';

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();
  const [openDeliveries, setOpenDeliveries] = useState<Delivery[]>([]);
  const [openTotal, setOpenTotal] = useState<number>(0);
  const [tracked, setTracked] = useState<Delivery[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsTotal, setReviewsTotal] = useState<number>(0);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditTotal, setAuditTotal] = useState<number>(0);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (!user) {
      setOpenDeliveries([]);
      setTracked([]);
      setReviews([]);
      setAuditLogs([]);
      return;
    }

    let cancelled = false;
    setFetching(true);

    const load = async () => {
      try {
        const revRes = await api.getReviews(1, 4);
        if (!cancelled) {
          setReviews(revRes.items);
          setReviewsTotal(revRes.meta.total);
        }
      } catch {
        // silent on dashboard summary
      }

      if (user.role === 'VOLUNTEER') {
        const local = loadTrackedDeliveries(user.id);
        if (!cancelled) setTracked(local);
        try {
          const delRes = await api.getOpenDeliveries(1, 4);
          if (!cancelled) {
            setOpenDeliveries(delRes.items);
            setOpenTotal(delRes.meta.total);
          }
        } catch {
          // silent
        }
      }

      if (user.role === 'ADMIN') {
        try {
          const audRes = await api.getAuditLogs(1, 4);
          if (!cancelled) {
            setAuditLogs(audRes.items);
            setAuditTotal(audRes.meta.total);
          }
        } catch {
          // silent
        }
      }

      if (!cancelled) setFetching(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const activeTrackedCount = tracked.filter((d) => d.status === 'ACCEPTED' || d.status === 'PICKED_UP').length;
  const deliveredTrackedCount = tracked.filter((d) => d.status === 'DELIVERED').length;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews.length).toFixed(1)
      : '—';

  return (
    <div className="space-y-8">
      {/* Emerald Hero Banner matching theme */}
      <section className="rounded-2xl bg-brand-600 px-6 py-10 text-white shadow-sm sm:px-10 sm:py-12">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Extra khabar safe vabe pouche dao, trust ar tracking niye.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-brand-50 sm:text-base">
            KhudaMukti volunteer delivery dispatch, receiver donor-review, ar admin audit log ke
            ek clean workspace e connect kore.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={user ? '/deliveries' : '/login'}
              className="inline-flex items-center justify-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
            >
              {user?.role === 'VOLUNTEER' ? 'Open deliveries' : user ? 'Go to deliveries' : 'Login to start'}
            </Link>
            <Link
              href="/reviews"
              className="inline-flex items-center justify-center rounded-lg border border-white/60 bg-transparent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              View reviews
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {user?.role === 'VOLUNTEER' ? (
          <>
            <div className="km-card p-5">
              <p className="text-sm text-gray-500">Open tasks now</p>
              <p className="mt-1 text-3xl font-bold text-brand-600">{fetching ? '…' : openTotal}</p>
            </div>
            <div className="km-card p-5">
              <p className="text-sm text-gray-500">Active (my queue)</p>
              <p className="mt-1 text-3xl font-bold text-blue-600">{activeTrackedCount}</p>
            </div>
            <div className="km-card p-5">
              <p className="text-sm text-gray-500">Delivered by me</p>
              <p className="mt-1 text-3xl font-bold text-gray-600">{deliveredTrackedCount}</p>
            </div>
          </>
        ) : user?.role === 'ADMIN' ? (
          <>
            <div className="km-card p-5">
              <p className="text-sm text-gray-500">Total audit logs</p>
              <p className="mt-1 text-3xl font-bold text-brand-600">{fetching ? '…' : auditTotal}</p>
            </div>
            <div className="km-card p-5">
              <p className="text-sm text-gray-500">Total reviews</p>
              <p className="mt-1 text-3xl font-bold text-blue-600">{fetching ? '…' : reviewsTotal}</p>
            </div>
            <div className="km-card p-5">
              <p className="text-sm text-gray-500">Recent avg rating</p>
              <p className="mt-1 text-3xl font-bold text-gray-600">{avgRating}</p>
            </div>
          </>
        ) : (
          <>
            <div className="km-card p-5">
              <p className="text-sm text-gray-500">Total reviews</p>
              <p className="mt-1 text-3xl font-bold text-brand-600">
                {authLoading || fetching ? '…' : user ? reviewsTotal : '—'}
              </p>
            </div>
            <div className="km-card p-5">
              <p className="text-sm text-gray-500">Recent avg rating</p>
              <p className="mt-1 text-3xl font-bold text-blue-600">
                {authLoading || fetching ? '…' : user ? avgRating : '—'}
              </p>
            </div>
            <div className="km-card p-5">
              <p className="text-sm text-gray-500">Your role</p>
              <p className="mt-1 text-2xl font-bold text-gray-700">{user ? user.role : 'Guest'}</p>
            </div>
          </>
        )}
      </section>

      {/* Latest items preview matching Image 2 */}
      {user?.role === 'VOLUNTEER' && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Latest open deliveries</h2>
            <Link
              href="/deliveries"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              See all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {openDeliveries.length === 0 ? (
            <div className="km-card p-6 text-sm text-gray-500">
              {fetching ? 'Loading open deliveries...' : 'Ekhon kono open delivery task nai. Notun claim hole ekhane dekha jabe.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {openDeliveries.slice(0, 2).map((d) => (
                <Link key={d.id} href={`/deliveries/${d.id}`} className="km-card-hover block p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-gray-900">
                      {d.claim?.listing?.title || `Delivery #${d.id}`}
                    </h3>
                    <DeliveryStatusBadge status={d.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="km-chip">delivery #{d.id}</span>
                    <span className="km-chip">claim #{d.claimId}</span>
                  </div>
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-gray-500">Progress</span>
                      <span className="font-semibold text-gray-900">
                        {d.claim?.quantity ?? '—'} {d.claim?.listing?.unit ?? 'units'}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all"
                        style={{ width: `${deliveryProgress(d.status)}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-4 space-y-1.5 text-xs text-gray-500">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{d.claim?.listing?.pickupAddress || 'Pickup address in claim details'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>Posted {timeAgo(d.createdAt)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {user && user.role !== 'VOLUNTEER' && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              {user.role === 'ADMIN' ? 'Latest audit activity' : 'Latest donor reviews'}
            </h2>
            <Link
              href={user.role === 'ADMIN' ? '/audit-logs' : '/reviews'}
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              See all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {user.role === 'ADMIN' ? (
            auditLogs.length === 0 ? (
              <div className="km-card p-6 text-sm text-gray-500">
                {fetching ? 'Loading audit logs...' : 'Ekhono kono audit log record hoyni.'}
              </div>
            ) : (
              <div className="km-card divide-y divide-gray-100">
                {auditLogs.slice(0, 4).map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <AuditActionBadge action={log.action} />
                      <span className="km-chip">{log.entity}</span>
                      <span className="text-sm font-medium text-gray-800">
                        {log.entityId ? `#${log.entityId}` : '—'}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">{timeAgo(log.createdAt)}</span>
                  </div>
                ))}
              </div>
            )
          ) : reviews.length === 0 ? (
            <div className="km-card p-6 text-sm text-gray-500">
              {fetching ? 'Loading reviews...' : 'Ekhono kono review post kora hoyni.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {reviews.slice(0, 2).map((review) => (
                <Link key={review.id} href={`/reviews/${review.id}`} className="km-card-hover block p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-gray-900">
                      {review.donor?.name || `Donor ${review.donorId}`}
                    </h3>
                    <StarRating value={review.rating} size="sm" />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="km-chip">claim #{review.claimId}</span>
                    <span className="km-chip">by {review.receiver?.name || review.receiverId}</span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-gray-600">
                    {review.comment || 'No written comment.'}
                  </p>
                  <p className="mt-3 text-xs text-gray-400">{timeAgo(review.createdAt)}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* How it works — Member 4 modules */}
      <section>
        <h2 className="mb-4 text-xl font-bold text-gray-900">How it works</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Link href="/deliveries" className="km-card-hover block p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Truck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-gray-900">1. Volunteer Delivery</h3>
            <p className="mt-1 text-sm text-gray-500">
              Open task dekho, accept koro, tarpor step by step Picked Up ar Delivered update koro.
            </p>
          </Link>

          <Link href="/reviews" className="km-card-hover block p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <MessageSquareHeart className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-gray-900">2. Donor Reviews</h3>
            <p className="mt-1 text-sm text-gray-500">
              Delivery complete hole receiver donor ke rating ar feedback dite, edit o delete korte parbe.
            </p>
          </Link>

          <Link href="/audit-logs" className="km-card-hover block p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <ClipboardList className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-gray-900">3. Admin Audit Logs</h3>
            <p className="mt-1 text-sm text-gray-500">
              Admin shob create/update/delete change er actor, IP ar old/new JSON snapshot dekhte parbe.
            </p>
          </Link>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs text-brand-800">
          <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" />
          <span>
            Member 4 (Anis Mahmud Ratul · 23-51922-2) Frontend — connected to NestJS API via{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">/api/proxy</code>.
          </span>
        </div>
      </section>
    </div>
  );
}
