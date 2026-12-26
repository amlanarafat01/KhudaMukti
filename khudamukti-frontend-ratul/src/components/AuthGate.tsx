'use client';

import React from 'react';
import Link from 'next/link';
import { Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import type { UserRole } from '@/types';

export function AuthGate({
  allowedRoles,
  roleHint,
  children,
}: {
  allowedRoles?: UserRole[];
  roleHint?: string;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="km-card p-10 text-center text-sm text-ink-muted">Checking session...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl bg-forest-900 px-8 py-12 text-center text-white shadow-ticket">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border-2 border-amberx-500 text-amberx-400">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Sign in required</h2>
          <p className="mt-2 text-sm text-forest-200">
            This board is protected with JWT authentication.{' '}
            {roleHint ? roleHint : 'Use a seeded demo account to jump straight in.'}
          </p>
          <Link href="/login" className="km-btn-amber mt-6">
            Go to sign in
          </Link>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-cream-200 bg-white px-8 py-12 text-center shadow-ticket">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amberx-500/15 text-amberx-600">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink">Access restricted</h2>
          <p className="mt-2 text-sm text-ink-muted">
            You are signed in as <span className="font-semibold text-ink">{user.role}</span>. This
            section is only available to{' '}
            <span className="font-semibold text-ink">{allowedRoles.join(' / ')}</span> accounts.
          </p>
          <Link href="/login" className="km-btn-forest mt-6">
            Switch account
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
