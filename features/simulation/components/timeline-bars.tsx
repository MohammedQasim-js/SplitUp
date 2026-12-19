'use client';

import type { ScenarioDefinition, TimelineSnapshot } from '@/types/scenario';
import { formatPaiseINR } from '@/lib/simulation/money';

export function TimelineBars({
  scenario,
  timeline,
}: {
  scenario: ScenarioDefinition;
  timeline: TimelineSnapshot[];
}) {
  if (timeline.length === 0) return null;

  const isInflation = scenario.mode === 'inflation';
  const isDebt = scenario.mode === 'debt';

  const maxValue = Math.max(
    10000,
    ...timeline.map((snap) =>
      isInflation
        ? Math.max(snap.savingsPaise, snap.futureGoalCostPaise, snap.purchasingPowerPaise)
        : Math.max(
            snap.availableCashPaise + snap.emergencyFundPaise + snap.savingsPaise,
            snap.outstandingDebtPaise
          )
    )
  );

  return (
    <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-solid)] p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold text-[var(--color-dark)]">
          Simulated timeline
        </h3>
        <p className="text-xs text-[var(--color-ink-muted)]">
          {isInflation
            ? 'Future cost vs. real purchasing power (illustrative)'
            : isDebt
            ? 'Total liquid reserves vs. outstanding debt'
            : 'Cash, emergency fund & goal savings over time'}
        </p>
      </div>

      <div className="space-y-3">
        {timeline.map((snap) => {
          if (isInflation) {
            const costPct = Math.min(100, Math.round((snap.futureGoalCostPaise / maxValue) * 100));
            const realPct = Math.min(100, Math.round((snap.purchasingPowerPaise / maxValue) * 100));
            return (
              <div key={`${snap.label}-${snap.monthIndex}`} className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--color-dark)]">{snap.label}</span>
                  <span className="font-mono tabular-nums text-[var(--color-ink-secondary)]">
                    Cost {formatPaiseINR(snap.futureGoalCostPaise)} · Real power{' '}
                    {formatPaiseINR(snap.purchasingPowerPaise)}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                    <div
                      className="h-full rounded-full bg-[#b68232] transition-all duration-300"
                      style={{ width: `${costPct}%` }}
                    />
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-300"
                      style={{ width: `${realPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          }

          const cashPct = Math.min(100, Math.round((snap.availableCashPaise / maxValue) * 100));
          const emergPct = Math.min(100, Math.round((snap.emergencyFundPaise / maxValue) * 100));
          const savePct = Math.min(100, Math.round((snap.savingsPaise / maxValue) * 100));
          const debtPct = Math.min(100, Math.round((snap.outstandingDebtPaise / maxValue) * 100));

          return (
            <div key={`${snap.label}-${snap.monthIndex}`} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--color-dark)]">
                  {snap.label}
                  {snap.eventsTriggered.length > 0 && (
                    <span className="ml-2 font-normal text-[var(--color-caution)]">
                      · {snap.eventsTriggered[0]}
                    </span>
                  )}
                </span>
                <span className="font-mono tabular-nums text-[var(--color-ink-secondary)]">
                  Cash {formatPaiseINR(snap.availableCashPaise)} · Buffer{' '}
                  {formatPaiseINR(snap.emergencyFundPaise)}
                  {snap.savingsPaise > 0 && ` · Goal ${formatPaiseINR(snap.savingsPaise)}`}
                  {snap.outstandingDebtPaise > 0 &&
                    ` · Debt ${formatPaiseINR(snap.outstandingDebtPaise)}`}
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                <div
                  title={`Available cash: ${formatPaiseINR(snap.availableCashPaise)}`}
                  className="h-full bg-[#3e8e7e] transition-all duration-300"
                  style={{ width: `${cashPct}%` }}
                />
                <div
                  title={`Emergency fund: ${formatPaiseINR(snap.emergencyFundPaise)}`}
                  className="h-full bg-[#123b36] transition-all duration-300"
                  style={{ width: `${emergPct}%` }}
                />
                <div
                  title={`Goal savings: ${formatPaiseINR(snap.savingsPaise)}`}
                  className="h-full bg-[#7db39d] transition-all duration-300"
                  style={{ width: `${savePct}%` }}
                />
              </div>
              {isDebt && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                  <div
                    title={`Outstanding debt: ${formatPaiseINR(snap.outstandingDebtPaise)}`}
                    className="h-full rounded-full bg-[#a84a43] transition-all duration-300"
                    style={{ width: `${debtPct}%` }}
                  />
                </div>
              )}
              {snap.uncoveredShortfallPaise > 0 && (
                <p className="text-[11px] font-medium text-[var(--color-risk)]">
                  Uncovered shortfall: {formatPaiseINR(snap.uncoveredShortfallPaise)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-1.5 border-t border-[var(--color-border)] pt-3 text-[11px] text-[var(--color-ink-muted)]">
        {isInflation ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#b68232]" aria-hidden="true" />
              Future goal cost
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-primary)]" aria-hidden="true" />
              Real purchasing power
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#3e8e7e]" aria-hidden="true" />
              Available cash
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#123b36]" aria-hidden="true" />
              Emergency fund
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#7db39d]" aria-hidden="true" />
              Savings / goal
            </span>
            {isDebt && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#a84a43]" aria-hidden="true" />
                Outstanding debt
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
