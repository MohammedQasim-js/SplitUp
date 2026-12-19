import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { GlassCard } from '@/components/ui/glass-card';
import { buttonVariants } from '@/components/ui/button';
import { SubtleEntrance } from '@/components/animations/page-transition';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'About SplitUp — Story-Based Money-Choice Simulator',
  description:
    'Learn how SplitUp helps people explore everyday financial trade-offs through fictional scenarios and transparent deterministic math.',
};

const DESIGN_PRINCIPLES = [
  {
    title: 'Experience over lecture',
    detail:
      'Every concept begins inside a short, relatable situation. Concise explanations follow only after you see how a choice changes the timeline.',
  },
  {
    title: 'Consequences are explainable',
    detail:
      'All numerical outcomes come from deterministic formulas and visible scenario assumptions — never from a generative AI model.',
  },
  {
    title: 'No judgmental scoring',
    detail:
      'Real money decisions involve trade-offs. SplitUp highlights how a choice protects liquidity, slows a goal, or raises cost without labeling learners good or bad.',
  },
  {
    title: 'Accessible by default',
    detail:
      'Guest access stays open, every story has readable HTML controls and tabular numbers, and reduced-motion plus 2D fallbacks remain built in.',
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 md:py-16">
      <SubtleEntrance className="space-y-12">
        <header className="space-y-4">
          <p className="text-sm font-medium text-[var(--color-primary)]">
            About SplitUp · HACKDAY 2.0 · FIN02
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-5xl">
            Financial literacy practiced through calm, fictional stories
          </h1>
          <p className="text-base leading-relaxed text-[var(--color-ink-secondary)] sm:text-lg">
            SplitUp addresses FIN02 — Story-Based Money-Choice Simulator. Rather than
            asking learners to read dense articles, SplitUp lets you make everyday trade-offs
            in fictional households and watch their simulated consequences unfold safely.
          </p>
        </header>

        <section aria-labelledby="principles-heading" className="space-y-5">
          <h2
            id="principles-heading"
            className="text-2xl font-semibold text-[var(--color-dark)]"
          >
            Core principles
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {DESIGN_PRINCIPLES.map((principle) => (
              <GlassCard key={principle.title} tone="soft" className="space-y-2">
                <h3 className="text-lg font-semibold text-[var(--color-dark)]">
                  {principle.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {principle.detail}
                </p>
              </GlassCard>
            ))}
          </div>
        </section>

        <section className="space-y-4 border-t border-[var(--color-border)] pt-10">
          <h2 className="text-2xl font-semibold text-[var(--color-dark)]">
            Boundary between simulation and explanation
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)] sm:text-base">
            The simulation engine is always the source of truth for cash balances,
            buffers, interest, late fees, and inflation-adjusted values. In a later stage,
            an optional explanation layer may help simplify concepts in plain language —
            strictly explaining numbers already computed by the engine.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/stories"
              className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
            >
              Explore stories
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/disclaimer"
              className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}
            >
              Read simulation disclaimer
            </Link>
          </div>
        </section>
      </SubtleEntrance>
    </div>
  );
}
