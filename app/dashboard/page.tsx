import type { Metadata } from 'next';
import Link from 'next/link';
import { LockKeyhole, ArrowRight } from 'lucide-react';
import { getPublishedScenarios } from '@/features/stories/data';
import { DashboardView } from '@/features/dashboard/dashboard-view';
import {
  fetchAccountDashboardData,
  getAuthContext,
} from '@/lib/supabase/repository';
import { GlassCard } from '@/components/ui/glass-card';
import { buttonVariants } from '@/components/ui/button';
import { SubtleEntrance } from '@/components/animations/page-transition';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Learning Dashboard — SplitUp',
  description:
    'Track your fictional simulation pathway and completed learning debriefs.',
};

export default async function DashboardPage() {
  const scenarios = getPublishedScenarios();
  const auth = await getAuthContext();

  // Case 1: Supabase configured & user signed in → show account dashboard with RLS-scoped records
  if (auth.configured && auth.supabase && auth.user) {
    const accountData = await fetchAccountDashboardData(auth.supabase, auth.user);
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 md:py-16">
        <SubtleEntrance className="space-y-10">
          <header className="max-w-2xl space-y-3">
            <p className="text-sm font-medium text-[var(--color-primary)]">
              Account progress
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-5xl">
              Your dashboard
            </h1>
            <p className="text-base leading-relaxed text-[var(--color-ink-secondary)]">
              Your completed runs and learning progress are saved privately to your account
              with server-verified deterministic calculations.
            </p>
          </header>

          <DashboardView
            scenarios={scenarios}
            mode="authenticated"
            supabaseConfigured
            accountData={accountData}
          />
        </SubtleEntrance>
      </div>
    );
  }

  // Case 2: Supabase configured, user not signed in → protected account gate (with guest reminder)
  if (auth.configured && !auth.user) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 md:py-20">
        <SubtleEntrance className="mx-auto max-w-xl space-y-6">
          <GlassCard tone="glass" className="space-y-5 p-8 text-center">
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-accent-soft)] text-[var(--color-dark)]">
              <LockKeyhole className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--color-dark)]">
                Sign in to open your cloud dashboard
              </h1>
              <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                Account dashboards are private to each signed-in learner. You never need an
                account to play any fictional story — guest mode remains completely free.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/auth/sign-in?next=/dashboard"
                className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
              >
                Sign in
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/auth/sign-up?next=/dashboard"
                className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}
              >
                Create account
              </Link>
            </div>
            <div className="border-t border-[var(--color-border)] pt-4">
              <Link
                href="/stories"
                className="text-xs font-medium text-[var(--color-ink-secondary)] underline underline-offset-4 hover:text-[var(--color-dark)]"
              >
                Keep exploring stories in guest mode
              </Link>
            </div>
          </GlassCard>
        </SubtleEntrance>
      </div>
    );
  }

  // Case 3: Supabase credentials not configured → seamless Guest Learner dashboard with honest status note
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 md:py-16">
      <SubtleEntrance className="space-y-10">
        <header className="max-w-2xl space-y-3">
          <p className="text-sm font-medium text-[var(--color-primary)]">
            Learning progress
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-5xl">
            Your dashboard
          </h1>
          <p className="text-base leading-relaxed text-[var(--color-ink-secondary)]">
            Explore your progress across fictional scenarios in guest mode. Local runs are
            stored only in this browser.
          </p>
        </header>

        <DashboardView
          scenarios={scenarios}
          mode="guest"
          supabaseConfigured={false}
        />
      </SubtleEntrance>
    </div>
  );
}
