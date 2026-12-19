'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/stories', label: 'Explore Stories' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/about', label: 'About' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-[var(--color-border)] bg-[rgba(228,238,234,0.88)] backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text wordmark */}
        <Link
          href="/"
          className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--color-dark)] whitespace-nowrap shrink-0"
        >
          SplitUp
        </Link>

        {/* Zone 2: Clean single-line text navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--color-ink-secondary)]"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : !item.href.includes('#') && pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'whitespace-nowrap shrink-0 transition-colors hover:text-[var(--color-dark)]',
                  isActive
                    ? 'text-[var(--color-dark)] underline decoration-[var(--color-primary)] decoration-2 underline-offset-8'
                    : 'underline-offset-8 hover:underline'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Account link + primary CTA (desktop) + compact menu trigger (mobile) */}
        <div className="flex items-center gap-4 shrink-0">
          <Link
            href="/auth/sign-in"
            className={cn(
              'hidden md:inline-flex whitespace-nowrap shrink-0 text-sm font-medium transition-colors hover:text-[var(--color-dark)]',
              pathname.startsWith('/auth')
                ? 'text-[var(--color-dark)] underline decoration-[var(--color-primary)] decoration-2 underline-offset-8'
                : 'text-[var(--color-ink-secondary)]'
            )}
          >
            Sign in
          </Link>
          <Link
            href="/stories"
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'hidden md:inline-flex'
            )}
          >
            Start Learning
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.65)] text-[var(--color-dark)] md:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="border-b border-[var(--color-border-strong)] bg-[#eef4f1] px-4 py-4 shadow-[var(--shadow-card)] md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                !item.href.includes('#') && pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex min-h-11 items-center rounded-[var(--radius-sm)] px-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--color-surface-muted)] text-[var(--color-dark)]'
                      : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-dark)]'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/auth/sign-in"
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex min-h-11 items-center rounded-[var(--radius-sm)] px-3 text-sm font-medium transition-colors',
                pathname.startsWith('/auth')
                  ? 'bg-[var(--color-surface-muted)] text-[var(--color-dark)]'
                  : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-dark)]'
              )}
            >
              Sign in
            </Link>
            <Link
              href="/stories"
              onClick={() => setMobileOpen(false)}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'md' }),
                'mt-3 w-full justify-center'
              )}
            >
              Start Learning
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
