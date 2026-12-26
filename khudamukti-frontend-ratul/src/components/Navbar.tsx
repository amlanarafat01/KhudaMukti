'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Leaf, LogOut, UserCircle2, Menu, X } from 'lucide-react';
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
  const [menuOpen, setMenuOpen] = React.useState(false);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
            <Leaf className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          <span className="text-lg font-bold tracking-tight text-brand-700">KhudaMukti</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-brand-50 text-brand-600'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900',
                )}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="ml-2 h-5 w-px bg-gray-200" />

          {user ? (
            <div className="ml-2 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                <UserCircle2 className="h-3.5 w-3.5 text-brand-600" />
                <span className="max-w-[110px] truncate">{user.name}</span>
                <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                  {user.role}
                </span>
              </span>
              <button
                onClick={handleLogout}
                title="Logout"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className={cn(
                'ml-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
                isActive('/login')
                  ? 'bg-brand-50 text-brand-600'
                  : 'bg-brand-600 text-white hover:bg-brand-700',
              )}
            >
              Login
            </Link>
          )}
        </nav>

        {/* Mobile menu button */}
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-700 hover:bg-gray-50 md:hidden"
          aria-label="Toggle menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t border-gray-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    'rounded-lg px-3 py-2 text-sm font-medium',
                    active ? 'bg-brand-50 text-brand-600' : 'text-gray-700 hover:bg-gray-50',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="my-2 border-t border-gray-100" />
            {user ? (
              <div className="flex items-center justify-between px-3 py-1">
                <div className="text-xs text-gray-700">
                  <span className="font-semibold">{user.name}</span>{' '}
                  <span className="rounded bg-brand-50 px-1.5 py-0.5 font-semibold text-brand-700">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-xs font-medium text-red-700 hover:underline"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="km-btn-primary mt-1 w-full"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
