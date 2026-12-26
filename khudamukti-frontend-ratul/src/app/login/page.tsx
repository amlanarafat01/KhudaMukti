'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Leaf, LogIn, UserPlus, Sparkles } from 'lucide-react';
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
        showToast(`Welcome back, ${profile.name}! (${profile.role})`, 'success');
        if (profile.role === 'ADMIN') router.push('/audit-logs');
        else if (profile.role === 'VOLUNTEER') router.push('/deliveries');
        else router.push('/reviews');
      } else {
        await register({ name: name.trim(), email: email.trim(), password, role });
        showToast('Account create hoyeche! Ekhon login koro.', 'success');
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

  const quickFill = async (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('Password@123');
    setError(null);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          {mode === 'login' ? 'Account Login' : 'Create Account'}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {mode === 'login'
            ? 'JWT token diye KhudaMukti te login koro ba nicher demo account select koro.'
            : 'Volunteer, Receiver ba Donor account create koro.'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Form Card */}
        <div className="km-card p-6 lg:col-span-3">
          {user && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
              <span>
                Currently logged in as <strong>{user.name}</strong> ({user.role})
              </span>
              <button
                type="button"
                onClick={logout}
                className="text-xs font-semibold text-red-700 hover:underline"
              >
                Logout
              </button>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="mb-5 inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors',
                mode === 'login' ? 'bg-white text-brand-700 shadow-sm' : 'text-gray-600 hover:text-gray-900',
              )}
            >
              <LogIn className="h-4 w-4" />
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors',
                mode === 'register' ? 'bg-white text-brand-700 shadow-sm' : 'text-gray-600 hover:text-gray-900',
              )}
            >
              <UserPlus className="h-4 w-4" />
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Full name</label>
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
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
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
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="km-input"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Exclude<UserRole, 'ADMIN'>)}
                  className="km-select w-full"
                >
                  <option value="VOLUNTEER">VOLUNTEER — Deliver open tasks</option>
                  <option value="RECEIVER">RECEIVER — Review donors after delivery</option>
                  <option value="DONOR">DONOR — View donor reviews</option>
                </select>
                <p className="mt-1 text-xs text-gray-400">
                  Admin account API diye register kora jay na (seeder create kore).
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <button type="submit" disabled={submitting} className="km-btn-primary w-full py-2.5">
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Login with JWT'
                  : 'Create Account'}
            </button>
          </form>
        </div>

        {/* Seeded Demo Accounts Card */}
        <div className="km-card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Sparkles className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold text-gray-900">Seeded Demo Accounts</h2>
          </div>
          <p className="mb-3 text-xs text-gray-500">
            Default password:{' '}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-gray-800">Password@123</code>
          </p>
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-100">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => quickFill(acc.email)}
                className="flex w-full items-start justify-between gap-2 px-3.5 py-3 text-left transition-colors hover:bg-brand-50/50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">{acc.label}</span>
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-gray-600">
                      {acc.role}
                    </span>
                  </div>
                  <p className="truncate font-mono text-[11px] text-brand-700">{acc.email}</p>
                  <p className="mt-0.5 text-[11px] text-gray-500">{acc.description}</p>
                </div>
                <span className="shrink-0 text-xs font-medium text-brand-600">Use</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
            <Leaf className="h-3.5 w-3.5 text-brand-600" />
            <span>Demo data backend e startup e automatically seed hoy.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
