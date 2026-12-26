'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/deliveries', label: 'Deliveries' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/audit-logs', label: 'Audit Logs' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-cream-200 bg-cream-100/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 py-3.5 sm:px-6">
        {/* Top bar row */}
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            {/* Golden amber ring logo mark matching group design */}
            <span className="flex h-6 w-6 items-center justify-center rounded-full border-[2.5px] border-amberx-500">
              <span className="h-1.5 w-1.5 rounded-full bg-forest-900" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-forest-900">
              KhudaMukti
            </span>
          </Link>

          {/* Desktop nav + CTA */}
          <div className="hidden items-center gap-2 md:flex">
            <nav className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-forest-900 text-white'
                        : 'text-ink hover:bg-cream-200/70',
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {user ? (
              <div className="ml-2 flex items-center gap-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-full bg-amberx-500 px-4 py-1.5 text-sm font-semibold text-forest-900 transition-colors hover:bg-amberx-400"
                  title={`Logged in as ${user.name} (${user.role})`}
                >
                  <span className="max-w-[96px] truncate">{user.role.charAt(0) + user.role.slice(1).toLowerCase()}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-cream-300 bg-white text-ink-muted transition-colors hover:border-brick-500/40 hover:bg-brick-50 hover:text-brick-600"
                  aria-label="Logout"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="ml-2 rounded-full bg-amberx-500 px-5 py-1.5 text-sm font-semibold text-forest-900 transition-colors hover:bg-amberx-400"
              >
                Sign in
              </Link>
            )}
          </div>

          {/* Mobile CTA on top right */}
          <div className="flex items-center gap-2 md:hidden">
            {user ? (
              <>
                <Link
                  href="/login"
                  className="rounded-full bg-amberx-500 px-3.5 py-1.5 text-xs font-semibold text-forest-900"
                >
                  {user.role.charAt(0) + user.role.slice(1).toLowerCase()}
                </Link>
                <button
                  onClick={handleLogout}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-cream-300 bg-white text-ink-muted"
                  aria-label="Logout"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-amberx-500 px-4 py-1.5 text-xs font-semibold text-forest-900"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>

        {/* Mobile inline nav pills matching screenshot */}
        <nav className="mt-3 flex flex-wrap items-center gap-1 md:hidden">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-full px-3.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'bg-forest-900 text-white'
                    : 'text-ink hover:bg-cream-200/70',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
