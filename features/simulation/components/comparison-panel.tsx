'use client';

import { useState } from 'react';
import type {
  BranchComparisonResult,
  ScenarioDefinition,
  SimulationResult,
} from '@/types/scenario';
import { formatPaiseINR } from '@/lib/simulation/money';
import { Button } from '@/components/ui/button';
import { FormField, SelectInput } from '@/components/ui/form-controls';
import { GlassCard } from '@/components/ui/glass-card';

export function ComparisonPanel({
  runId,
  scenario,
  baselineResult,
}: {
  runId: string;
  scenario: ScenarioDefinition;
  baselineResult: SimulationResult;
}) {
  const defaultAlt = scenario.steps.map((step, idx) => {
    const chosen = baselineResult.selectedChoiceIds[idx];
    const other = step.choices.find((c) => c.id !== chosen) ?? step.choices[0];
    return other.id;
  });

  const [altChoiceIds, setAltChoiceIds] = useState<string[]>(defaultAlt);
  const [comparison, setComparison] = useState<BranchComparisonResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/runs/${runId}/compare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alternativeChoiceIds: altChoiceIds }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Unable to compare paths.');
      }
      setComparison(data.comparison);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compare paths.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlassCard tone="soft" className="space-y-5">
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-[var(--color-primary)]">
          Comparative outcomes
        </p>
        <h3 className="text-xl font-semibold text-[var(--color-dark)]">
          Compare an alternative decision path
        </h3>
        <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
          Select a different sequence of fictional choices below to see the exact
          deterministic trade-offs calculated on the server.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {scenario.steps.map((step, idx) => (
          <FormField
            key={step.id}
            htmlFor={`alt-step-${step.id}`}
            label={`Step ${idx + 1}: ${step.title}`}
          >
            <SelectInput
              id={`alt-step-${step.id}`}
              value={altChoiceIds[idx] ?? step.choices[0].id}
              onChange={(event) => {
                const next = [...altChoiceIds];
                next[idx] = event.target.value;
                setAltChoiceIds(next);
              }}
            >
              {step.choices.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.title}
                </option>
              ))}
            </SelectInput>
          </FormField>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" size="md" onClick={handleCompare} disabled={loading}>
          {loading ? 'Calculating comparison…' : 'Compare paths'}
        </Button>
        {error && (
          <p role="alert" className="text-xs text-[var(--color-risk)]">
            {error}
          </p>
        )}
      </div>

      {comparison && (
        <div className="space-y-4 border-t border-[var(--color-border)] pt-5">
          <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
            {comparison.neutralSummary}
          </p>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border-strong)] text-xs text-[var(--color-ink-muted)]">
                  <th className="py-2.5 pr-4 font-medium">Metric</th>
                  <th className="py-2.5 px-4 font-medium text-right">Your run</th>
                  <th className="py-2.5 px-4 font-medium text-right">Alternative path</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {comparison.metrics.map((metric) => {
                  const sign = metric.deltaPaise > 0 ? '+' : '';
                  return (
                    <tr key={metric.key}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[var(--color-dark)]">
                          {metric.label}
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)]">
                          {metric.tradeOffNote}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--color-dark)]">
                        {formatPaiseINR(metric.baselinePaise)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--color-dark)]">
                        {formatPaiseINR(metric.alternativePaise)}
                      </td>
                      <td className="py-3 pl-4 text-right font-mono tabular-nums text-[var(--color-ink-secondary)]">
                        {metric.deltaPaise === 0
                          ? '—'
                          : `${sign}${formatPaiseINR(metric.deltaPaise)}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="font-mono text-[11px] text-[var(--color-ink-muted)]">
            {comparison.disclaimer}
          </p>
        </div>
      )}
    </GlassCard>
  );
}
