'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  ChevronDown,
  ChevronUp,
  Eye,
  RotateCcw,
} from 'lucide-react';
import type {
  ChoiceRecord,
  CompletedRunSummary,
  ScenarioDefinition,
  SimulationResult,
  SimulationSession,
} from '@/types/scenario';
import { formatPaiseINR } from '@/lib/simulation/money';
import { buildInitialFinancialState } from '@/lib/simulation/state-machine';
import { Button, buttonVariants } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ErrorState } from '@/components/ui/states';
import { TimelineScene } from '@/components/three/TimelineScene';
import { SceneFallback } from '@/components/three/scene-fallback';
import { usePrefersReducedMotion } from '@/hooks/use-reduced-motion';
import { FinancialStateStrip } from './financial-state-strip';
import { TimelineBars } from './timeline-bars';
import { ComparisonPanel } from './comparison-panel';
import { LearningCoachPanel } from '@/features/coach/learning-coach-panel';
import { cn } from '@/lib/utils';

const GUEST_STORAGE_KEY = 'splitup_completed_runs_v1';

function recordCompletedGuestRun(
  scenario: ScenarioDefinition,
  result: SimulationResult,
  runId: string
) {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    const existing: CompletedRunSummary[] = raw ? JSON.parse(raw) : [];
    const entry: CompletedRunSummary = {
      runId,
      slug: scenario.slug,
      title: scenario.title,
      completedAt: result.calculatedAt,
      availableCashPaise: result.finalState.availableCashPaise,
      savingsPaise: result.finalState.savingsPaise,
      emergencyFundPaise: result.finalState.emergencyFundPaise,
      outstandingDebtPaise: result.finalState.outstandingDebtPaise,
      selectedChoiceIds: result.selectedChoiceIds,
    };
    const next = [entry, ...existing.filter((item) => item.runId !== runId)].slice(0, 20);
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Non-critical guest history storage
  }
}

export function StoryPlayer({
  scenario,
  autoStart = false,
}: {
  scenario: ScenarioDefinition;
  autoStart?: boolean;
}) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [session, setSession] = useState<SimulationSession | null>(null);
  const [lastChoice, setLastChoice] = useState<ChoiceRecord | null>(null);
  const [finalResult, setFinalResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLedger, setShowLedger] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [reflectionText, setReflectionText] = useState('');
  const [selectedViewMode, setSelectedViewMode] = useState<'3d' | '2d' | null>(null);
  const [reviewStepIndex, setReviewStepIndex] = useState<number | null>(null);

  const viewMode: '3d' | '2d' = selectedViewMode ?? (prefersReducedMotion ? '2d' : '3d');
  const initialPreviewState = buildInitialFinancialState(scenario);

  const startRun = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLastChoice(null);
    setFinalResult(null);
    setShowLedger(false);
    setReviewStepIndex(null);
    setReflectionText('');

    try {
      const response = await fetch('/api/simulation/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storyId: scenario.id,
          slug: scenario.slug,
          storyVersion: scenario.version,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Unable to start simulation.');
      }
      setSession({ ...data.session, stage: 'CHOICES' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start simulation.');
    } finally {
      setLoading(false);
    }
  }, [scenario.id, scenario.slug, scenario.version]);

  useEffect(() => {
    if (!autoStart) return;
    let cancelled = false;

    const boot = async () => {
      try {
        const response = await fetch('/api/simulation/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            storyId: scenario.id,
            slug: scenario.slug,
            storyVersion: scenario.version,
          }),
        });
        const data = await response.json();
        if (!cancelled && response.ok && data.ok) {
          setSession({ ...data.session, stage: 'CHOICES' });
        }
      } catch {
        if (!cancelled) {
          setError('Unable to start simulation automatically.');
        }
      }
    };

    void boot();
    return () => {
      cancelled = true;
    };
  }, [autoStart, scenario.id, scenario.slug, scenario.version]);

  const handleChoose = async (stepId: string, choiceId: string) => {
    if (!session || loading) return;
    setLoading(true);
    setError(null);
    setReviewStepIndex(null);
    const idempotencyKey = `${session.runId}-${stepId}-${choiceId}`;

    try {
      const response = await fetch('/api/simulation/choice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          runId: session.runId,
          stepId,
          choiceId,
          idempotencyKey,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Unable to process choice.');
      }

      setSession(data.session);
      setLastChoice(data.lastChoice);

      if (data.result) {
        let finalPayload = data.result;
        try {
          const completeRes = await fetch('/api/simulation/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ runId: session.runId }),
          });
          const completeData = await completeRes.json();
          if (completeRes.ok && completeData.ok && completeData.result) {
            finalPayload = completeData.result;
          }
        } catch {
          // Keep already calculated deterministic result if completion ping drops.
        }
        setFinalResult(finalPayload);
        if (data.persistenceMode !== 'supabase') {
          recordCompletedGuestRun(scenario, finalPayload, session.runId);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process choice.');
    } finally {
      setLoading(false);
    }
  };

  const handleContinueToNextStep = () => {
    if (!session) return;
    setReviewStepIndex(null);
    setSession({ ...session, stage: 'CHOICES' });
  };

  const activeState = session ? session.state : initialPreviewState;
  const activeMonth = session ? session.currentMonth : 0;
  const activeStepIndex = session ? session.currentStepIndex : 0;
  const activeStage = session ? session.stage : 'INTRODUCTION';
  const currentStep =
    session && session.currentStepIndex < scenario.steps.length
      ? scenario.steps[session.currentStepIndex]
      : null;

  const reviewedChoice =
    session && reviewStepIndex !== null ? session.choicesMade[reviewStepIndex] ?? null : null;

  const progressCount = session ? session.choicesMade.length : 0;
  const currentChapterLabel = currentStep
    ? scenario.chapters.find((c) => c.id === currentStep.chapterId)?.title ?? currentStep.title
    : session?.stage === 'COMPLETE'
      ? 'Completed — Learning debrief'
      : scenario.chapters[0]?.title ?? 'Introduction';

  return (
    <section
      aria-labelledby="simulator-heading"
      data-testid="story-player"
      data-stage={activeStage}
      data-view-mode={viewMode}
      className="space-y-6 rounded-[var(--radius-xl)] border border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.52)] p-4 shadow-[var(--shadow-card)] sm:p-7"
    >
      <div className="flex flex-col gap-4 border-b border-[var(--color-border)] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="font-mono text-[11px] tracking-[0.04em] text-[var(--color-ink-muted)]">
            SPLITUP · SIMULATION — FICTIONAL EXAMPLES — NO REAL MONEY · v{scenario.version}
          </p>
          <h2 id="simulator-heading" className="text-2xl font-semibold text-[var(--color-dark)]">
            {scenario.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedViewMode(viewMode === '3d' ? '2d' : '3d')}
            aria-label={viewMode === '3d' ? 'Switch to 2D accessible view' : 'Switch to 3D interactive view'}
            data-testid="toggle-3d-2d"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.78)] px-3 py-2 text-xs font-medium text-[var(--color-dark)] transition-colors hover:bg-white cursor-pointer"
          >
            {viewMode === '3d' ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Switch to 2D
              </>
            ) : (
              <>
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                Switch to 3D
              </>
            )}
          </button>

          {session && (
            <Button variant="secondary" size="sm" onClick={startRun} disabled={loading}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restart story
            </Button>
          )}
        </div>
      </div>

      {session && (
        <ProgressBar
          value={progressCount}
          max={scenario.steps.length}
          label={`Chapter progress (${progressCount} of ${scenario.steps.length} decisions)`}
        />
      )}

      {error && (
        <ErrorState
          title="Simulation could not advance"
          message={error}
          action={
            <Button variant="secondary" size="sm" onClick={startRun}>
              Restart story
            </Button>
          }
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[1.45fr_0.55fr] lg:items-start">
        <div className="space-y-4">
          {viewMode === '3d' ? (
            <TimelineScene
              scenario={scenario}
              state={activeState}
              currentMonth={activeMonth}
              currentStepIndex={activeStepIndex}
              stage={activeStage}
            />
          ) : (
            <SceneFallback
              title={scenario.title}
              description="All financial calculations, chapters, and alternative comparisons work identically in accessible 2D mode."
              scenario={scenario}
              state={activeState}
              currentMonth={activeMonth}
            />
          )}

          <FinancialStateStrip scenario={scenario} state={activeState} />
        </div>

        <aside
          aria-label="Live financial status and assumptions"
          className="glass-panel rounded-[var(--radius-xl)] p-5 space-y-5"
        >
          <div className="space-y-1 border-b border-[var(--color-border)] pb-3.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--color-primary)]">
              Current chapter
            </p>
            <p className="text-sm font-semibold text-[var(--color-dark)]">{currentChapterLabel}</p>
            <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
              Month {activeMonth} of {scenario.assumptions.horizonMonths} · {scenario.persona.name}
            </p>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[var(--color-ink-muted)]">Available cash</dt>
              <dd className="font-mono font-semibold tabular-nums text-[var(--color-dark)]">
                {formatPaiseINR(activeState.availableCashPaise)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[var(--color-ink-muted)]">Emergency reserve</dt>
              <dd className="font-mono font-semibold tabular-nums text-[var(--color-dark)]">
                {formatPaiseINR(activeState.emergencyFundPaise)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[var(--color-ink-muted)]">Savings / goal</dt>
              <dd className="font-mono font-semibold tabular-nums text-[var(--color-dark)]">
                {formatPaiseINR(activeState.savingsPaise)}
              </dd>
            </div>
            {scenario.mode === 'debt' && (
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[var(--color-ink-muted)]">Outstanding debt</dt>
                <dd
                  className={cn(
                    'font-mono font-semibold tabular-nums',
                    activeState.defaultTriggered ? 'text-[var(--color-risk)]' : 'text-[var(--color-dark)]'
                  )}
                >
                  {formatPaiseINR(activeState.outstandingDebtPaise)}
                </dd>
              </div>
            )}
            {activeState.uncoveredShortfallPaise > 0 && (
              <div className="rounded-[var(--radius-sm)] border border-[rgba(148,52,48,0.28)] bg-[var(--color-risk-bg)] px-3 py-2 text-xs text-[var(--color-risk)]">
                Uncovered shortfall: {formatPaiseINR(activeState.uncoveredShortfallPaise)}
              </div>
            )}
            {activeState.defaultTriggered && (
              <div className="rounded-[var(--radius-sm)] border border-[rgba(148,52,48,0.28)] bg-[var(--color-risk-bg)] px-3 py-2 text-xs text-[var(--color-risk)]">
                Missed-payment default rule triggered ({activeState.missedPaymentCount} missed).
              </div>
            )}
          </dl>

          <div className="border-t border-[var(--color-border)] pt-3.5">
            <button
              type="button"
              onClick={() => setShowAssumptions((open) => !open)}
              aria-expanded={showAssumptions}
              className="flex w-full items-center justify-between gap-2 text-xs font-semibold text-[var(--color-dark)] cursor-pointer"
            >
              <span>Explicit assumptions</span>
              {showAssumptions ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>

            {showAssumptions && (
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                <p className="font-medium text-[var(--color-dark)]">{scenario.assumptions.label}</p>
                <p>{scenario.assumptions.compoundingConvention}</p>
                <p>{scenario.assumptions.inflationConvention}</p>
                {scenario.assumptions.incomeVarianceNote && <p>{scenario.assumptions.incomeVarianceNote}</p>}
              </div>
            )}
          </div>
        </aside>
      </div>

      <AnimatePresence mode="wait">
        {!session && (
          <motion.div
            key="intro-panel"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
          >
            <GlassCard tone="soft" className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--color-primary)]">
                  Before you begin — transparent assumptions
                </p>
                <h3 className="text-xl font-semibold text-[var(--color-dark)]">
                  {scenario.assumptions.label}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {scenario.assumptions.compoundingConvention}
                </p>
                <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {scenario.assumptions.inflationConvention}
                </p>
                {scenario.assumptions.incomeVarianceNote && (
                  <p className="text-sm font-medium text-[var(--color-dark)]">
                    {scenario.assumptions.incomeVarianceNote}
                  </p>
                )}
              </div>

              <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                {scenario.assumptions.caveats.map((caveat) => (
                  <li key={caveat}>{caveat}</li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button variant="primary" size="lg" onClick={startRun} disabled={loading}>
                  {loading ? 'Starting simulation…' : 'Start simulation'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  All calculations run deterministically on the server in integer paise.
                </p>
              </div>
            </GlassCard>
          </motion.div>
        )}

        {session && reviewedChoice && (
          <motion.div
            key={`review-${reviewedChoice.stepId}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <GlassCard tone="soft" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs text-[var(--color-primary)]">
                  REVIEWING PREVIOUS CHAPTER · MONTH {reviewedChoice.monthEnd}
                </p>
                <button
                  type="button"
                  onClick={() => setReviewStepIndex(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-dark)] underline underline-offset-4 cursor-pointer"
                >
                  Return to active chapter
                </button>
              </div>
              <h3 className="text-xl font-semibold text-[var(--color-dark)]">
                {reviewedChoice.stepTitle} — {reviewedChoice.choiceTitle}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                {reviewedChoice.consequenceSummary}
              </p>
              <div className="flex flex-wrap gap-4 border-t border-[var(--color-border)] pt-3 font-mono text-xs text-[var(--color-dark)] tabular-nums">
                <span>Cash after: {formatPaiseINR(reviewedChoice.stateAfter.availableCashPaise)}</span>
                <span>Emergency after: {formatPaiseINR(reviewedChoice.stateAfter.emergencyFundPaise)}</span>
                {scenario.mode === 'debt' && (
                  <span>Debt after: {formatPaiseINR(reviewedChoice.stateAfter.outstandingDebtPaise)}</span>
                )}
              </div>
            </GlassCard>
          </motion.div>
        )}

        {session && !reviewedChoice && session.stage === 'CONSEQUENCES' && lastChoice && (
          <motion.div
            key={`consequence-${lastChoice.stepId}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
          >
            <GlassCard tone="glass" className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--color-primary)]">
                  Outcome after Month {lastChoice.monthEnd} · {lastChoice.choiceTitle}
                </p>
                <h3 className="text-xl font-semibold text-[var(--color-dark)]">
                  What changed in this fictional run
                </h3>
                <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {lastChoice.consequenceSummary}
                </p>
              </div>

              {lastChoice.eventsTriggered.length > 0 && (
                <div className="rounded-[var(--radius-md)] border border-[rgba(138,90,20,0.25)] bg-[var(--color-caution-bg)] p-4 text-sm text-[var(--color-caution)]">
                  <p className="font-medium">Event triggered</p>
                  <ul className="mt-1 list-disc pl-5 text-xs text-[var(--color-ink-secondary)]">
                    {lastChoice.eventsTriggered.map((title) => (
                      <li key={title}>{title}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" size="md" onClick={handleContinueToNextStep}>
                  Continue to next decision
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                {session.choicesMade.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setReviewStepIndex(session.choicesMade.length - 1)}>
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Review previous choice
                  </Button>
                )}
              </div>
            </GlassCard>
          </motion.div>
        )}

        {session && !reviewedChoice && session.stage === 'CHOICES' && currentStep && (
          <motion.div
            key={`step-${currentStep.id}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
            <GlassCard tone="soft" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--color-primary)] tabular-nums">
                  Decision {session.currentStepIndex + 1} of {scenario.steps.length}
                </p>
                {session.choicesMade.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setReviewStepIndex(session.choicesMade.length - 1)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-dark)] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Previous chapter
                  </button>
                )}
              </div>
              <h3 className="text-2xl font-semibold text-[var(--color-dark)]">{currentStep.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)] sm:text-base">
                {currentStep.narrative}
              </p>
              <p className="pt-1 text-sm font-semibold text-[var(--color-dark)]">{currentStep.prompt}</p>
            </GlassCard>

            <div className="grid gap-4 md:grid-cols-2">
              {currentStep.choices.map((choice) => (
                <div
                  key={choice.id}
                  className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.86)] p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--color-primary)] hover:shadow-[var(--shadow-card)]"
                >
                  <div className="space-y-2">
                    <p className="text-[11px] text-[var(--color-ink-muted)]">{choice.tags.join(' · ')}</p>
                    <h4 className="text-lg font-semibold text-[var(--color-dark)]">{choice.title}</h4>
                    <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">{choice.summary}</p>
                    <p className="pt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                      Trade-off: {choice.immediateTradeOff}
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    disabled={loading}
                    onClick={() => handleChoose(currentStep.id, choice.id)}
                    className="mt-5 w-full justify-between"
                  >
                    <span>Choose this path</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-accent-soft)] p-4 text-sm">
              <p className="font-semibold text-[var(--color-dark)]">
                Concept note: {currentStep.conceptCallout.term}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                {currentStep.conceptCallout.explanation}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {session && session.choicesMade.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-4">
          <span className="text-xs font-medium text-[var(--color-ink-muted)] mr-1">
            Completed chapters:
          </span>
          {session.choicesMade.map((record, idx) => (
            <button
              key={record.stepId}
              type="button"
              onClick={() => setReviewStepIndex(reviewStepIndex === idx ? null : idx)}
              className={cn(
                'rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs transition-colors cursor-pointer',
                reviewStepIndex === idx
                  ? 'border-[var(--color-dark)] bg-[var(--color-dark)] text-[#f2f7f5]'
                  : 'border-[var(--color-border)] bg-[rgba(255,255,255,0.72)] text-[var(--color-ink-secondary)] hover:text-[var(--color-dark)]'
              )}
            >
              {idx + 1}. {record.choiceTitle}
            </button>
          ))}
        </div>
      )}

      {session && session.timeline.length > 0 && (
        <TimelineBars scenario={scenario} timeline={session.timeline} />
      )}

      {session && session.stage === 'COMPLETE' && finalResult && (
        <div className="space-y-6 pt-2">
          <GlassCard tone="glass" className="space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--color-primary)]">
                Learning debrief · Deterministic run complete
              </p>
              <h3 className="text-2xl font-semibold text-[var(--color-dark)] sm:text-3xl">
                {finalResult.debrief.headline}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)] sm:text-base">
                {finalResult.debrief.plainLanguageSummary}
              </p>
            </div>

            <div className="grid gap-6 border-t border-[var(--color-border)] pt-5 md:grid-cols-2">
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-[var(--color-dark)]">Key takeaways</h4>
                <ul className="space-y-2 text-sm text-[var(--color-ink-secondary)]">
                  {finalResult.debrief.keyTakeaways.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <span className="mt-0.5 font-mono text-xs text-[var(--color-primary)]">—</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-[var(--color-dark)]">Habits to practice</h4>
                <ul className="space-y-2 text-sm text-[var(--color-ink-secondary)]">
                  {finalResult.debrief.habitsToPractice.map((habit) => (
                    <li key={habit} className="flex items-start gap-2.5">
                      <span className="mt-0.5 font-mono text-xs text-[var(--color-primary)]">—</span>
                      <span>{habit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white/60 p-4 space-y-2">
              <label htmlFor="reflection-note" className="block text-sm font-medium text-[var(--color-dark)]">
                Reflection: {finalResult.debrief.reflectionPrompt}
              </label>
              <textarea
                id="reflection-note"
                rows={2}
                value={reflectionText}
                onChange={(event) => setReflectionText(event.target.value)}
                placeholder="Write a brief takeaway for yourself (kept locally in this browser tab only)"
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm text-[var(--color-dark)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-primary)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button variant="secondary" size="md" onClick={startRun}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Replay this story
              </Button>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/dashboard" className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}>
                  View dashboard
                </Link>
                {finalResult.debrief.nextStorySlug && (
                  <Link href={`/stories/${finalResult.debrief.nextStorySlug}`} className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}>
                    Next story
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>

            <p className="text-xs text-[var(--color-ink-muted)]">{finalResult.debrief.caveat}</p>
          </GlassCard>

          <LearningCoachPanel
            storyId={scenario.id}
            slug={scenario.slug}
            storyVersion={scenario.version}
            choiceIds={finalResult.selectedChoiceIds}
          />

          <ComparisonPanel runId={session.runId} scenario={scenario} baselineResult={finalResult} />
        </div>
      )}

      {session && session.ledger.length > 0 && (
        <div className="border-t border-[var(--color-border)] pt-4">
          <button
            type="button"
            onClick={() => setShowLedger((open) => !open)}
            aria-expanded={showLedger}
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-dark)] cursor-pointer"
          >
            {showLedger ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
            Inspect deterministic ledger ({session.ledger.length} entries)
          </button>

          {showLedger && (
            <div className="mt-4 overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-solid)]">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--color-border-strong)] text-[var(--color-ink-muted)]">
                    <th className="p-3 font-medium">Month</th>
                    <th className="p-3 font-medium">Entry</th>
                    <th className="p-3 font-medium text-right">Amount</th>
                    <th className="p-3 font-medium text-right">Cash after</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {session.ledger.map((entry) => (
                    <tr key={entry.id}>
                      <td className="p-3 font-mono tabular-nums text-[var(--color-ink-muted)]">M{entry.monthIndex}</td>
                      <td className="p-3">
                        <p className="font-medium text-[var(--color-dark)]">{entry.label}</p>
                        {entry.note && <p className="text-[11px] text-[var(--color-ink-muted)]">{entry.note}</p>}
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums text-[var(--color-dark)]">
                        {entry.amountPaise > 0 ? '+' : ''}
                        {formatPaiseINR(entry.amountPaise)}
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums text-[var(--color-ink-secondary)]">
                        {formatPaiseINR(entry.availableCashAfterPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
