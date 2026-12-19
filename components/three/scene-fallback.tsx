import { cn } from '@/lib/utils';
import { formatPaiseINR } from '@/lib/simulation/money';
import type { EngineFinancialState, ScenarioDefinition } from '@/types/scenario';

export interface SceneFallbackProps {
  title: string;
  description: string;
  className?: string;
  scenario?: ScenarioDefinition;
  state?: EngineFinancialState;
  currentMonth?: number;
}

export function SceneFallback({
  title,
  description,
  className,
  scenario,
  state,
  currentMonth = 0,
}: SceneFallbackProps) {
  if (scenario && state) {
    const emergencyRatio = Math.min(100, Math.round((state.emergencyFundPaise / 1200000) * 100));
    const goalTarget = Math.max(1, state.goalTargetPaise || scenario.assumptions.goalTargetAmount * 100);
    const goalRatio = Math.min(100, Math.round((state.goalProgressPaise / goalTarget) * 100));
    const startDebt = Math.max(1, scenario.assumptions.startingDebtBalance * 100);
    const debtRatio = Math.min(100, Math.round((state.outstandingDebtPaise / (startDebt * 1.35)) * 100));
    const nominalGoal = Math.max(1, scenario.assumptions.goalTargetAmount * 100);
    const futureRatio = Math.min(100, Math.round((Math.max(nominalGoal, state.futureGoalCostPaise) / (nominalGoal * 2.4)) * 100));
    const ppRatio = Math.min(100, Math.round((state.purchasingPowerPaise / (nominalGoal * 2.4)) * 100));

    return (
      <div
        data-testid="scene-fallback-2d"
        className={cn(
          'flex h-full min-h-[280px] flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[linear-gradient(160deg,#edf4f0_0%,#d4e5dc_100%)] p-6',
          className
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] tracking-[0.04em] text-[var(--color-ink-muted)]">
              2D ACCESSIBLE VIEW · MONTH {currentMonth}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-[var(--color-dark)]">{title}</h3>
          </div>
          <span className="font-mono text-xs tabular-nums text-[var(--color-dark)]">
            Cash {formatPaiseINR(state.availableCashPaise)}
          </span>
        </div>

        <div className="my-5 grid gap-3 sm:grid-cols-2">
          {scenario.mode === 'cashflow' && (
            <>
              <SchematicMeter label="Emergency reserve" value={formatPaiseINR(state.emergencyFundPaise)} percent={emergencyRatio} tone="primary" />
              <SchematicMeter label="Course goal progress" value={`${formatPaiseINR(state.goalProgressPaise)} / ${formatPaiseINR(goalTarget)}`} percent={goalRatio} tone="dark" />
            </>
          )}
          {scenario.mode === 'debt' && (
            <>
              <SchematicMeter label="Outstanding balance" value={formatPaiseINR(state.outstandingDebtPaise)} percent={debtRatio} tone={state.defaultTriggered ? 'risk' : 'caution'} />
              <SchematicMeter label="Interest + late fees" value={formatPaiseINR(state.interestAccumulatedPaise + state.feesAccumulatedPaise)} percent={Math.min(100, Math.round(((state.interestAccumulatedPaise + state.feesAccumulatedPaise) / 400000) * 100))} tone="risk" />
            </>
          )}
          {scenario.mode === 'seasonal' && (
            <>
              <SchematicMeter label="Monsoon emergency buffer" value={formatPaiseINR(state.emergencyFundPaise)} percent={Math.min(100, Math.round((state.emergencyFundPaise / 1600000) * 100))} tone={currentMonth === 3 || currentMonth === 4 ? 'caution' : 'primary'} />
              <SchematicMeter label="Uncovered shortfall" value={formatPaiseINR(state.uncoveredShortfallPaise)} percent={state.uncoveredShortfallPaise > 0 ? Math.min(100, Math.round((state.uncoveredShortfallPaise / 800000) * 100)) : 0} tone={state.uncoveredShortfallPaise > 0 ? 'risk' : 'primary'} />
            </>
          )}
          {scenario.mode === 'inflation' && (
            <>
              <SchematicMeter label="Real purchasing power" value={formatPaiseINR(state.purchasingPowerPaise)} percent={ppRatio} tone="primary" />
              <SchematicMeter label="Future target price" value={formatPaiseINR(state.futureGoalCostPaise)} percent={futureRatio} tone="caution" />
            </>
          )}
        </div>

        <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">{description}</p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[linear-gradient(155deg,#e4eeea_0%,#c9dfd3_100%)] p-8 text-center',
        className
      )}
    >
      <p className="text-xs font-medium text-[var(--color-ink-muted)]">2D accessible preview</p>
      <h3 className="mt-2 text-lg font-semibold text-[var(--color-dark)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--color-ink-secondary)]">{description}</p>
    </div>
  );
}

function SchematicMeter({
  label,
  value,
  percent,
  tone,
}: {
  label: string;
  value: string;
  percent: number;
  tone: 'primary' | 'dark' | 'caution' | 'risk';
}) {
  const barColor =
    tone === 'risk'
      ? 'bg-[var(--color-risk)]'
      : tone === 'caution'
        ? 'bg-[var(--color-caution)]'
        : tone === 'dark'
          ? 'bg-[var(--color-dark)]'
          : 'bg-[var(--color-primary)]';

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[rgba(255,255,255,0.72)] p-3.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-[var(--color-ink-muted)]">{label}</span>
        <span className="font-mono font-medium tabular-nums text-[var(--color-dark)]">{value}</span>
      </div>
      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[rgba(18,59,54,0.1)]">
        <div className={cn('h-full rounded-full transition-all duration-300', barColor)} style={{ width: `${Math.max(percent > 0 ? 4 : 0, percent)}%` }} />
      </div>
    </div>
  );
}
