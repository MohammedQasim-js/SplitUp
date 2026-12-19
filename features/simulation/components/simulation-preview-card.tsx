'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Info } from 'lucide-react';
import type { ScenarioDefinition } from '@/types/scenario';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { formatINR, formatPercent } from '@/lib/utils/format';

export function SimulationPreviewCard({
  scenario,
}: {
  scenario: ScenarioDefinition;
}) {
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);

  return (
    <>
      <GlassCard tone="glass" className="space-y-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[var(--color-ink-muted)]">
            Simulation briefing · Version {scenario.version}
          </p>
          <h2 className="text-xl font-semibold text-[var(--color-dark)]">
            Transparent starting assumptions
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
            {scenario.assumptions.label}.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-4 border-y border-[var(--color-border)] py-4 text-sm">
          <div>
            <dt className="text-xs text-[var(--color-ink-muted)]">Starting cash</dt>
            <dd className="mt-0.5 font-mono tabular-nums font-medium text-[var(--color-dark)]">
              {formatINR(scenario.assumptions.startingCashBalance)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-ink-muted)]">Time horizon</dt>
            <dd className="mt-0.5 font-mono tabular-nums font-medium text-[var(--color-dark)]">
              {scenario.assumptions.horizonMonths} months
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-ink-muted)]">Example interest</dt>
            <dd className="mt-0.5 font-mono tabular-nums font-medium text-[var(--color-dark)]">
              {formatPercent(scenario.assumptions.annualInterestRatePct)} / yr
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-ink-muted)]">Example inflation</dt>
            <dd className="mt-0.5 font-mono tabular-nums font-medium text-[var(--color-dark)]">
              {formatPercent(scenario.assumptions.annualInflationRatePct)} / yr
            </dd>
          </div>
        </dl>

        <Button
          variant="secondary"
          size="md"
          onClick={() => setAssumptionsOpen(true)}
          className="w-full"
        >
          <Info className="h-4 w-4" aria-hidden="true" />
          View formula caveats
        </Button>

        <Link
          href="/stories"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-dark)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to all stories
        </Link>
      </GlassCard>

      <Dialog
        open={assumptionsOpen}
        onClose={() => setAssumptionsOpen(false)}
        title={`Assumptions for ${scenario.title}`}
        description="Every rate and event in this story is a labelled fictional example."
      >
        <div className="space-y-4 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white/60 p-4 space-y-2">
            <p className="text-xs font-medium text-[var(--color-dark)]">
              Formula conventions
            </p>
            <p>{scenario.assumptions.compoundingConvention}</p>
            <p>{scenario.assumptions.inflationConvention}</p>
          </div>
          <ul className="list-disc space-y-1.5 pl-5">
            {scenario.assumptions.caveats.map((caveat) => (
              <li key={caveat}>{caveat}</li>
            ))}
          </ul>
          <div className="flex justify-end pt-2">
            <Button size="sm" onClick={() => setAssumptionsOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
