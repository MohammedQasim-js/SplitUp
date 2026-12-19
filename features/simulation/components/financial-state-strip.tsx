'use client';

import type { EngineFinancialState, ScenarioDefinition } from '@/types/scenario';
import { formatPaiseINR } from '@/lib/simulation/money';
import { cn } from '@/lib/utils';

interface MetricItem {
  label: string;
  value: string;
  note?: string;
  tone?: 'default' | 'positive' | 'caution' | 'risk';
}

export function FinancialStateStrip({
  scenario,
  state,
}: {
  scenario: ScenarioDefinition;
  state: EngineFinancialState;
}) {
  const items: MetricItem[] = [
    {
      label: 'Available cash',
      value: formatPaiseINR(state.availableCashPaise),
      note: 'Liquid today',
    },
    {
      label: 'Emergency fund',
      value: formatPaiseINR(state.emergencyFundPaise),
      note: 'Reserved cushion',
      tone: state.emergencyFundPaise > 0 ? 'positive' : 'default',
    },
    {
      label: scenario.mode === 'inflation' ? 'Nominal goal savings' : 'Savings / goal',
      value: formatPaiseINR(state.savingsPaise),
      note:
        state.goalTargetPaise > 0
          ? `Target ${formatPaiseINR(state.goalTargetPaise)}`
          : 'General reserve',
    },
  ];

  if (scenario.mode === 'debt' || state.outstandingDebtPaise > 0) {
    items.push({
      label: 'Outstanding debt',
      value: formatPaiseINR(state.outstandingDebtPaise),
      note:
        state.defaultTriggered
          ? 'Illustrative default triggered'
          : state.missedPaymentCount > 0
          ? `${state.missedPaymentCount} missed payment(s)`
          : `${scenario.assumptions.annualInterestRatePct}%/yr example rate`,
      tone: state.defaultTriggered
        ? 'risk'
        : state.outstandingDebtPaise > 0
        ? 'caution'
        : 'positive',
    });
  }

  if (
    scenario.mode === 'debt' ||
    state.interestAccumulatedPaise > 0 ||
    state.feesAccumulatedPaise > 0
  ) {
    items.push({
      label: 'Interest + fees',
      value: formatPaiseINR(state.interestAccumulatedPaise + state.feesAccumulatedPaise),
      note: `Int ${formatPaiseINR(state.interestAccumulatedPaise)} · Fees ${formatPaiseINR(state.feesAccumulatedPaise)}`,
      tone:
        state.interestAccumulatedPaise + state.feesAccumulatedPaise > 0
          ? 'caution'
          : 'default',
    });
  }

  if (scenario.mode === 'inflation') {
    const years = state.effectiveHorizonMonths / 12;
    items.push(
      {
        label: 'Future goal cost',
        value: formatPaiseINR(state.futureGoalCostPaise),
        note: `${state.effectiveInflationRatePct}%/yr over ${Number.isInteger(years) ? years : years.toFixed(1)} yr`,
        tone: 'caution',
      },
      {
        label: 'Real purchasing power',
        value: formatPaiseINR(state.purchasingPowerPaise),
        note: 'In today’s rupees',
        tone: state.purchasingPowerPaise < state.savingsPaise ? 'caution' : 'default',
      }
    );
  }

  if (state.uncoveredShortfallPaise > 0) {
    items.push({
      label: 'Uncovered shortfall',
      value: formatPaiseINR(state.uncoveredShortfallPaise),
      note: 'Cash clamped at ₹0',
      tone: 'risk',
    });
  }

  const gridColsClass =
    items.length <= 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : items.length === 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';

  return (
    <dl className={cn('grid gap-3', gridColsClass)}>
      {items.map((item) => (
        <div
          key={item.label}
          className={cn(
            'rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[rgba(255,255,255,0.72)] p-3.5',
            item.tone === 'risk' && 'border-[rgba(148,52,48,0.3)] bg-[var(--color-risk-bg)]',
            item.tone === 'caution' && 'border-[rgba(138,90,20,0.22)] bg-[rgba(138,90,20,0.06)]'
          )}
        >
          <dt className="text-[11px] font-medium text-[var(--color-ink-muted)]">
            {item.label}
          </dt>
          <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--color-dark)]">
            {item.value}
          </dd>
          {item.note && (
            <p
              className={cn(
                'mt-0.5 text-[11px] leading-snug',
                item.tone === 'risk'
                  ? 'text-[var(--color-risk)] font-medium'
                  : item.tone === 'caution'
                  ? 'text-[var(--color-caution)]'
                  : item.tone === 'positive'
                  ? 'text-[var(--color-positive)]'
                  : 'text-[var(--color-ink-muted)]'
              )}
            >
              {item.note}
            </p>
          )}
        </div>
      ))}
    </dl>
  );
}
