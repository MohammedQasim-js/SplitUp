import type { Metadata } from 'next';
import Link from 'next/link';
import { GlassCard } from '@/components/ui/glass-card';
import { SubtleEntrance } from '@/components/animations/page-transition';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Privacy Information — SplitUp',
  description:
    'How SplitUp minimizes data collection and supports guest-first learning with no sensitive financial credentials.',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 md:py-16">
      <SubtleEntrance className="space-y-10">
        <header className="space-y-3">
          <p className="text-sm font-medium text-[var(--color-primary)]">
            Data minimization & guest-first access
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-5xl">
            Privacy information
          </h1>
          <p className="text-base leading-relaxed text-[var(--color-ink-secondary)]">
            SplitUp is built so you can explore fictional money stories safely without
            sharing personal banking details or sensitive financial records.
          </p>
        </header>

        <div className="space-y-6">
          <GlassCard tone="soft" className="space-y-2.5">
            <h2 className="text-xl font-semibold text-[var(--color-dark)]">
              Current stage: guest-only foundation
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              No account creation, external database storage, or third-party AI calls are
              active in this foundational build. You can browse all four story briefings and
              documentation without signing in.
            </p>
          </GlassCard>

          <GlassCard tone="soft" className="space-y-2.5">
            <h2 className="text-xl font-semibold text-[var(--color-dark)]">
              What we never ask for
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              <li>Bank account numbers, credentials, or transaction statements.</li>
              <li>UPI IDs, card numbers, CVVs, PINs, or one-time passwords (OTPs).</li>
              <li>Personal income declarations or government identity documents.</li>
            </ul>
          </GlassCard>

          <GlassCard tone="soft" className="space-y-2.5">
            <h2 className="text-xl font-semibold text-[var(--color-dark)]">
              Planned optional features
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              When optional account persistence and educational explanations are added in
              later stages, they will use least-privilege access controls (Row Level
              Security), server-only API keys, and sanitized simulation summaries — while
              keeping guest access available.
            </p>
          </GlassCard>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/stories"
            className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
          >
            Explore stories
          </Link>
          <Link
            href="/disclaimer"
            className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}
          >
            Simulation disclaimer
          </Link>
        </div>
      </SubtleEntrance>
    </div>
  );
}
