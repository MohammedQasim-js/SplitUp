import type { Metadata } from 'next';
import Link from 'next/link';
import { GlassCard } from '@/components/ui/glass-card';
import { SubtleEntrance } from '@/components/animations/page-transition';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Simulation Disclaimer — SplitUp',
  description:
    'Important educational disclaimer: SplitUp uses fictional examples and involves no real money, banking integrations, or personalized financial advice.',
};

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 md:py-16">
      <SubtleEntrance className="space-y-10">
        <header className="space-y-3">
          <p className="font-mono text-xs tracking-[0.04em] text-[var(--color-primary)]">
            SIMULATION — FICTIONAL EXAMPLES — NO REAL MONEY
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-5xl">
            Simulation & education disclaimer
          </h1>
          <p className="text-base leading-relaxed text-[var(--color-ink-secondary)]">
            SplitUp is an interactive financial-literacy learning tool created strictly for
            education. It is not a bank, lender, payment service, broker, or investment adviser.
          </p>
        </header>

        <div className="space-y-6">
          <GlassCard tone="soft" className="space-y-3">
            <h2 className="text-xl font-semibold text-[var(--color-dark)]">
              No real money or financial services
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              <li>No real-money transactions, wallets, UPI integrations, or payment gateways.</li>
              <li>No bank connections, account linking, or real investment execution.</li>
              <li>SplitUp never asks for bank logins, UPI IDs, OTPs, PINs, or card numbers.</li>
              <li>No real lender, bank, card, mutual fund, stock, or crypto product is promoted or recommended.</li>
            </ul>
          </GlassCard>

          <GlassCard tone="soft" className="space-y-3">
            <h2 className="text-xl font-semibold text-[var(--color-dark)]">
              Fictional scenarios and illustrative math
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              Every character, household budget, salary, expense, unexpected event, interest
              rate, late fee, and inflation percentage shown inside SplitUp is synthetic and
              designed to demonstrate broad educational concepts. Illustrative monthly
              compounding and inflation formulas are simplified teaching models — they do not
              represent any bank’s actual APR, fee schedule, credit-bureau outcome, or economic
              forecast.
            </p>
          </GlassCard>

          <GlassCard tone="soft" className="space-y-3">
            <h2 className="text-xl font-semibold text-[var(--color-dark)]">
              Not personalized financial advice
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              Nothing in SplitUp constitutes personalized financial, investment, legal, or tax
              advice, nor a promise or guarantee of financial returns. SplitUp does not imply
              endorsement by the Reserve Bank of India (RBI), SEBI, or any other regulator.
              Before making real-world financial decisions, consult official sources or a
              qualified, appropriately registered professional.
            </p>
          </GlassCard>

          <GlassCard tone="soft" className="space-y-3">
            <h2 className="text-xl font-semibold text-[var(--color-dark)]">
              Deterministic calculations
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              All numerical outcomes are computed by transparent, tested application formulas.
              Any optional AI explanation layer introduced in later stages is restricted to
              explaining already-calculated results in simpler language and cannot invent or
              alter figures.
            </p>
          </GlassCard>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/stories"
            className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
          >
            Back to stories
          </Link>
          <Link
            href="/privacy"
            className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}
          >
            Read privacy information
          </Link>
        </div>
      </SubtleEntrance>
    </div>
  );
}
