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
      <div className="km-card p-10 text-center text-sm text-gray-500">
        Session check hocche...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="km-card mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900">Age login koro</h2>
        <p className="mt-1.5 text-sm text-gray-500">
          Ei page ta protected (JWT required). {roleHint ? roleHint : 'Demo account diye ek click e login korte parbe.'}
        </p>
        <Link href="/login" className="km-btn-primary mt-5">
          Login page e jao
        </Link>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="km-card mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900">Access restricted</h2>
        <p className="mt-1.5 text-sm text-gray-500">
          Tumi ekhon <span className="font-semibold text-gray-800">{user.role}</span> hishebe logged in aso. Ei page ta sudhu{' '}
          <span className="font-semibold text-gray-800">{allowedRoles.join(' / ')}</span> er jonno.
        </p>
        <Link href="/login" className="km-btn-outline mt-5">
          Onno account e switch koro
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
