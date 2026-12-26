'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LogIn, Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { ApiError } from '@/lib/api';
import { DEMO_ACCOUNTS, type UserRole } from '@/types';
import { cn } from '@/lib/utils';

export default function LoginPage() {
  const router = useRouter();
  const { user, login, register, logout } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('volunteer@khudamukti.test');
  const [password, setPassword] = useState('Password@123');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Exclude<UserRole, 'ADMIN'>>('VOLUNTEER');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const profile = await login(email.trim(), password);
        showToast(`Welcome back, ${profile.name}!`, 'success');
        if (profile.role === 'ADMIN') router.push('/audit-logs');
        else if (profile.role === 'VOLUNTEER') router.push('/deliveries');
        else router.push('/reviews');
      } else {
        await register({ name: name.trim(), email: email.trim(), password, role });
        showToast('Account created. You can sign in now.', 'success');
        setMode('login');
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Something went wrong';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('Password@123');
    setError(null);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-forest-900 sm:text-4xl">
          {mode === 'login' ? 'Sign in to KhudaMukti' : 'Create your account'}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {mode === 'login'
            ? 'Authenticate with JWT or pick a seeded demo account on the right.'
            : 'Register as a volunteer, receiver, or donor.'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Card */}
        <div className="km-card p-6 sm:p-8 lg:col-span-7">
          {user && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-fresh-500/25 bg-fresh-50 px-4 py-3 text-sm text-forest-900">
              <span>
                Signed in as <strong>{user.name}</strong> ({user.role})
              </span>
              <button
                type="button"
                onClick={logout}
                className="text-xs font-semibold text-brick-600 hover:underline"
              >
                Sign out
              </button>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="mb-6 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={cn(mode === 'login' ? 'km-tab-active' : 'km-tab', 'gap-1.5')}
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={cn(mode === 'register' ? 'km-tab-active' : 'km-tab', 'gap-1.5')}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Anis Mahmud Ratul"
                  className="km-input"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@khudamukti.test"
                className="km-input"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="km-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-forest-900"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Exclude<UserRole, 'ADMIN'>)}
                  className="km-select w-full"
                >
                  <option value="VOLUNTEER">VOLUNTEER — Deliver open tasks</option>
                  <option value="RECEIVER">RECEIVER — Review donors after delivery</option>
                  <option value="DONOR">DONOR — View donor reviews</option>
                </select>
                <p className="mt-1.5 text-xs text-ink-subtle">
                  Admin accounts are created by the backend seeder and cannot self-register.
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-brick-500/30 bg-brick-50 px-4 py-3 text-sm text-brick-600">
                {error}
              </div>
            )}

            <button type="submit" disabled={submitting} className="km-btn-amber w-full py-3">
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </div>

        {/* Dark Forest Demo Accounts Card */}
        <div className="rounded-3xl bg-forest-900 p-6 text-white shadow-ticket lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-amberx-500 text-amberx-400">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold">Seeded demo accounts</h2>
              <p className="text-xs text-forest-200">
                Password: <code className="font-mono text-amberx-400">Password@123</code>
              </p>
            </div>
          </div>

          <div className="mt-5 divide-y divide-white/10">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => quickFill(acc.email)}
                className="flex w-full items-start justify-between gap-3 py-3.5 text-left transition-colors hover:text-amberx-400"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-white">{acc.label}</span>
                    <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-forest-200">
                      {acc.role}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-amberx-400">{acc.email}</p>
                  <p className="mt-0.5 text-xs text-forest-200">{acc.description}</p>
                </div>
                <span className="mt-1 shrink-0 rounded-full border border-white/25 px-3 py-1 text-[11px] font-semibold text-white">
                  Use
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
