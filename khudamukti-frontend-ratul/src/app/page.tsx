'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, ShieldCheck, User } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { loadTrackedDeliveries } from '@/lib/local-deliveries';
import { AuditActionBadge, DeliveryStatusBadge, StatusBadge } from '@/components/StatusBadge';
import { RingGauge, type RingTone } from '@/components/RingGauge';
import { SegmentedBar } from '@/components/SegmentedBar';
import { TicketCard } from '@/components/TicketCard';
import { deliveryProgress, deliveryStepIndex, timeAgo } from '@/lib/utils';
import type { AuditLog, Delivery, Review } from '@/types';

function deliveryTone(status: string): RingTone {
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

function actionTone(action: string): RingTone {
  switch (action.toUpperCase()) {
    case 'CREATE':
      return 'green';
    case 'UPDATE':
      return 'amber';
    case 'DELETE':
      return 'red';
    default:
      return 'muted';
  }
}

function renderDeliveryTicket(d: Delivery, notchColor: string) {
  const step = deliveryStepIndex(d.status);
  const pct = deliveryProgress(d.status);
  const tone = deliveryTone(d.status);
  return (
    <Link key={`${notchColor}-${d.id}`} href={`/deliveries/${d.id}`} className="block">
      <TicketCard
        notchColor={notchColor}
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
            <h3 className="line-clamp-1 font-display text-[15px] font-bold text-ink">
              {d.claim?.listing?.title || `Delivery #${d.id}`}
            </h3>
            <DeliveryStatusBadge status={d.status} />
          </div>
          <p className="mt-0.5 text-xs text-ink-subtle">claim #{d.claimId}</p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            <span className="truncate">
              {d.claim?.listing?.pickupAddress || `Pickup linked to claim #${d.claimId}`}
            </span>
          </div>
        </div>

        <div className="mt-3.5">
          <p className="mb-1.5 text-xs text-ink-muted">
            <strong className="font-semibold text-ink">{d.claim?.quantity ?? step}</strong>{' '}
            {d.claim?.listing?.unit ? `${d.claim.listing.unit} claimed` : 'of 4 steps complete'}
          </p>
          <SegmentedBar value={pct} tone={tone} />
        </div>
      </TicketCard>
    </Link>
  );
}

function renderReviewTicket(r: Review, notchColor: string) {
  const tone: RingTone = r.rating >= 4 ? 'green' : r.rating === 3 ? 'amber' : 'red';
  return (
    <Link key={`${notchColor}-r-${r.id}`} href={`/reviews/${r.id}`} className="block">
      <TicketCard
        notchColor={notchColor}
        stub={<RingGauge value={r.rating} max={5} label={`${r.rating}.0`} sublabel="rating" tone={tone} />}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-display text-[15px] font-bold text-ink">
              {r.donor?.name || `Donor ${r.donorId}`}
            </h3>
            <StatusBadge label={`${r.rating}/5`} variant={tone} />
          </div>
          <p className="mt-0.5 text-xs text-ink-subtle">claim #{r.claimId}</p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-muted">
            <User className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            <span className="truncate">{r.comment || `Reviewed by ${r.receiver?.name || r.receiverId}`}</span>
          </div>
        </div>
        <div className="mt-3.5">
          <p className="mb-1.5 text-xs text-ink-muted">
            <strong className="font-semibold text-ink">{r.rating}</strong> of 5 stars · {timeAgo(r.createdAt)}
          </p>
          <SegmentedBar value={r.rating} max={5} segments={5} tone={tone} />
        </div>
      </TicketCard>
    </Link>
  );
}

function renderAuditTicket(log: AuditLog, notchColor: string) {
  const tone = actionTone(log.action);
  const short = log.action.toUpperCase().slice(0, 3);
  return (
    <Link key={`${notchColor}-a-${log.id}`} href="/audit-logs" className="block">
      <TicketCard
        notchColor={notchColor}
        stub={<RingGauge value={tone === 'green' ? 100 : tone === 'amber' ? 65 : 35} label={short} sublabel="event" tone={tone} />}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-display text-[15px] font-bold text-ink">
              {log.entity}
            </h3>
            <AuditActionBadge action={log.action} />
          </div>
          <p className="mt-0.5 text-xs text-ink-subtle">
            entity #{log.entityId || '—'} · log #{log.id}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            <span className="truncate">by {log.userId || 'system'}</span>
          </div>
        </div>
        <div className="mt-3.5">
          <p className="mb-1.5 text-xs text-ink-muted">
            <strong className="font-semibold text-ink">{log.ip || 'local'}</strong> · {timeAgo(log.createdAt)}
          </p>
          <SegmentedBar value={tone === 'green' ? 10 : tone === 'amber' ? 6 : 3} max={10} tone={tone} />
        </div>
      </TicketCard>
    </Link>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const [openDeliveries, setOpenDeliveries] = useState<Delivery[]>([]);
  const [openTotal, setOpenTotal] = useState(0);
  const [tracked, setTracked] = useState<Delivery[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsTotal, setReviewsTotal] = useState(0);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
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
        const revRes = await api.getReviews(1, 6);
        if (!cancelled) {
          setReviews(revRes.items);
          setReviewsTotal(revRes.meta.total);
        }
      } catch {
        // silent preview
      }

      if (user.role === 'VOLUNTEER') {
        try {
          const myRes = await api.getMyDeliveries(1, 50);
          if (!cancelled) setTracked(myRes.items);
        } catch {
          const local = loadTrackedDeliveries(user.id);
          if (!cancelled) setTracked(local);
        }
        try {
          const delRes = await api.getOpenDeliveries(1, 6);
          if (!cancelled) {
            setOpenDeliveries(delRes.items);
            setOpenTotal(delRes.meta.total);
          }
        } catch {
          // silent preview
        }
      }

      if (user.role === 'ADMIN') {
        try {
          const audRes = await api.getAuditLogs(1, 6);
          if (!cancelled) {
            setAuditLogs(audRes.items);
            setAuditTotal(audRes.meta.total);
          }
        } catch {
          // silent preview
        }
      }

      if (!cancelled) setFetching(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const activeTrackedCount = tracked.filter(
    (d) => d.status === 'ACCEPTED' || d.status === 'PICKED_UP',
  ).length;
  const deliveredTrackedCount = tracked.filter((d) => d.status === 'DELIVERED').length;

  // Pick cards to display in the Hero right-hand stack (always looks polished even before sign in)
  const renderHeroCards = () => {
    if (user?.role === 'VOLUNTEER' && openDeliveries.length > 0) {
      return openDeliveries.slice(0, 2).map((d) => renderDeliveryTicket(d, 'bg-forest-900'));
    }
    if (user?.role === 'ADMIN' && auditLogs.length > 0) {
      return auditLogs.slice(0, 2).map((l) => renderAuditTicket(l, 'bg-forest-900'));
    }
    if (reviews.length > 0) {
      return reviews.slice(0, 2).map((r) => renderReviewTicket(r, 'bg-forest-900'));
    }

    // Clean preview ticket cards when guest or empty database
    return (
      <>
        <TicketCard
          notchColor="bg-forest-900"
          hover={false}
          stub={<RingGauge value={75} label="3/4" sublabel="step" tone="green" />}
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-[15px] font-bold text-ink">Vegetable khichuri</h3>
              <StatusBadge label="Picked up" variant="amber" />
            </div>
            <p className="mt-0.5 text-xs text-ink-subtle">volunteer dispatch</p>
            <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
              <span className="truncate">Mirpur 10, near the metro station</span>
            </div>
          </div>
          <div className="mt-3.5">
            <p className="mb-1.5 text-xs text-ink-muted">
              <strong className="font-semibold text-ink">25</strong> plates on the way
            </p>
            <SegmentedBar value={75} tone="green" />
          </div>
        </TicketCard>

        <TicketCard
          notchColor="bg-forest-900"
          hover={false}
          stub={<RingGauge value={5} max={5} label="5.0" sublabel="rating" tone="green" />}
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-[15px] font-bold text-ink">Community Kitchen</h3>
              <StatusBadge label="Verified" variant="green" />
            </div>
            <p className="mt-0.5 text-xs text-ink-subtle">donor review</p>
            <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-muted">
              <User className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
              <span className="truncate">Warm meals delivered right on time</span>
            </div>
          </div>
          <div className="mt-3.5">
            <p className="mb-1.5 text-xs text-ink-muted">
              <strong className="font-semibold text-ink">5</strong> of 5 stars
            </p>
            <SegmentedBar value={5} max={5} segments={5} tone="green" />
          </div>
        </TicketCard>
      </>
    );
  };

  return (
    <div>
      {/* Full-bleed dark forest green Hero matching group redesign */}
      <section className="relative overflow-hidden bg-forest-900 text-white">
        {/* Decorative concentric ring arcs behind right column */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          className="pointer-events-none absolute -right-28 top-1/2 h-[640px] w-[640px] -translate-y-1/2 opacity-90"
        >
          <circle
            cx="320"
            cy="300"
            r="250"
            fill="none"
            stroke="#164b3b"
            strokeWidth="2.5"
          />
          <circle
            cx="320"
            cy="300"
            r="205"
            fill="none"
            stroke="#f4b928"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="620 900"
            transform="rotate(-55 320 300)"
          />
          <circle
            cx="320"
            cy="300"
            r="160"
            fill="none"
            stroke="#164b3b"
            strokeWidth="2"
          />
        </svg>

        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-20">
          {/* Left copy column */}
          <div className="lg:col-span-6">
            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              Delivered fast?
              <br />
              Every meal reaches
              <br />
              safely.
            </h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-forest-200 sm:text-base">
              KhudaMukti tracks volunteer deliveries, donor reviews, and full audit trails so every
              surplus plate arrives with trust.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={user ? '/deliveries' : '/login'} className="km-btn-amber">
                {user?.role === 'VOLUNTEER' ? 'Open deliveries' : user ? 'Go to deliveries' : 'Sign in to start'}
              </Link>
              <Link href="/reviews" className="km-btn-outline-dark">
                Browse reviews
              </Link>
            </div>
          </div>

          {/* Right stacked ticket cards column */}
          <div className="lg:col-span-6">
            <p className="mb-3 text-xs font-medium text-forest-200">On the board right now</p>
            <div className="space-y-3.5">{renderHeroCards()}</div>
          </div>
        </div>
      </section>

      {/* Cream editorial body */}
      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        {/* Summary sentence matching Image 3 */}
        <section className="max-w-3xl">
          {user?.role === 'VOLUNTEER' ? (
            <p className="font-display text-xl font-normal leading-snug text-ink-muted sm:text-2xl">
              <strong className="font-bold text-ink">
                {fetching ? '…' : openTotal} {openTotal === 1 ? 'delivery is' : 'deliveries are'} open right now.
              </strong>{' '}
              {activeTrackedCount} in your active queue and {deliveredTrackedCount} completed by you.
            </p>
          ) : user?.role === 'ADMIN' ? (
            <p className="font-display text-xl font-normal leading-snug text-ink-muted sm:text-2xl">
              <strong className="font-bold text-ink">
                {fetching ? '…' : auditTotal} audit {auditTotal === 1 ? 'event' : 'events'} recorded.
              </strong>{' '}
              {reviewsTotal} community {reviewsTotal === 1 ? 'review has' : 'reviews have'} been posted.
            </p>
          ) : user ? (
            <p className="font-display text-xl font-normal leading-snug text-ink-muted sm:text-2xl">
              <strong className="font-bold text-ink">
                {fetching ? '…' : reviewsTotal} {reviewsTotal === 1 ? 'review is' : 'reviews are'} on the board.
              </strong>{' '}
              Signed in as {user.name} ({user.role}).
            </p>
          ) : (
            <p className="font-display text-xl font-normal leading-snug text-ink-muted sm:text-2xl">
              <strong className="font-bold text-ink">Deliveries, reviews and audit logs</strong>{' '}
              connected cleanly to the KhudaMukti NestJS API. Sign in with a demo account to explore live data.
            </p>
          )}
        </section>

        {/* Fresh on the board (3-column ticket grid matching Image 3) */}
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              Fresh on the board
            </h2>
            <Link
              href={
                user?.role === 'VOLUNTEER'
                  ? '/deliveries'
                  : user?.role === 'ADMIN'
                    ? '/audit-logs'
                    : '/reviews'
              }
              className="text-xs font-medium text-ink underline underline-offset-4 transition-colors hover:text-forest-700"
            >
              See all{' '}
              {user?.role === 'VOLUNTEER'
                ? 'deliveries'
                : user?.role === 'ADMIN'
                  ? 'audit logs'
                  : 'reviews'}
            </Link>
          </div>

          {user?.role === 'VOLUNTEER' && openDeliveries.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {openDeliveries.slice(0, 3).map((d) => renderDeliveryTicket(d, 'bg-cream-100'))}
            </div>
          ) : user?.role === 'ADMIN' && auditLogs.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {auditLogs.slice(0, 3).map((l) => renderAuditTicket(l, 'bg-cream-100'))}
            </div>
          ) : reviews.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviews.slice(0, 3).map((r) => renderReviewTicket(r, 'bg-cream-100'))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Link href="/deliveries" className="block">
                <TicketCard
                  stub={<RingGauge value={25} label="1/4" sublabel="step" tone="green" />}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-[15px] font-bold text-ink">Volunteer Deliveries</h3>
                      <StatusBadge label="Open" variant="green" />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-subtle">/deliveries</p>
                    <p className="mt-2.5 text-xs text-ink-muted">
                      Accept open tasks and track pickup to drop-off.
                    </p>
                  </div>
                  <SegmentedBar value={25} tone="green" className="mt-4" />
                </TicketCard>
              </Link>

              <Link href="/reviews" className="block">
                <TicketCard
                  stub={<RingGauge value={5} max={5} label="5.0" sublabel="stars" tone="green" />}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-[15px] font-bold text-ink">Donor Reviews</h3>
                      <StatusBadge label="Trust" variant="green" />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-subtle">/reviews</p>
                    <p className="mt-2.5 text-xs text-ink-muted">
                      Rate donors after delivery and edit your feedback.
                    </p>
                  </div>
                  <SegmentedBar value={5} max={5} segments={5} tone="green" className="mt-4" />
                </TicketCard>
              </Link>

              <Link href="/audit-logs" className="block">
                <TicketCard
                  stub={<RingGauge value={70} label="LOG" sublabel="admin" tone="amber" />}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-[15px] font-bold text-ink">Audit Logs</h3>
                      <StatusBadge label="Admin" variant="amber" />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-subtle">/audit-logs</p>
                    <p className="mt-2.5 text-xs text-ink-muted">
                      Review before and after JSON snapshots for changes.
                    </p>
                  </div>
                  <SegmentedBar value={70} tone="amber" className="mt-4" />
                </TicketCard>
              </Link>
            </div>
          )}
        </section>

        {/* How it works — exact 3-step horizontal timeline matching Image 3 */}
        <section className="pb-4">
          <h2 className="mb-8 font-display text-2xl font-bold tracking-tight text-ink">
            How it works
          </h2>
          <div className="relative grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
            {/* Horizontal connecting line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-4 right-4 top-4 hidden h-px bg-cream-300 md:block"
            />
            {[
              {
                num: '1',
                title: 'Accept',
                desc: 'Volunteers browse open delivery tasks and accept a pickup before the listing expires.',
                href: '/deliveries',
              },
              {
                num: '2',
                title: 'Deliver & Review',
                desc: 'Advance status from Picked Up to Delivered, then receivers rate donors with feedback.',
                href: '/reviews',
              },
              {
                num: '3',
                title: 'Audit',
                desc: 'Admins inspect every create, update and delete event with actor, IP and JSON snapshots.',
                href: '/audit-logs',
              },
            ].map((step) => (
              <Link key={step.num} href={step.href} className="group relative block">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest-900 font-display text-xs font-bold text-white transition-transform group-hover:scale-105">
                  {step.num}
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-ink group-hover:text-forest-700">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{step.desc}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
