'use client';

import { useMemo, useState } from 'react';
import type { EngineFinancialState, ScenarioDefinition, SimulationStage } from '@/types/scenario';
import { formatPaiseINR } from '@/lib/simulation/money';
import { StoryCanvas } from './StoryCanvas';
import { StoryCamera } from './StoryCamera';
import { StoryEnvironment } from './StoryEnvironment';
import { AnimatedFinancialObjects } from './AnimatedFinancialObjects';
import { InteractiveMarkers, type SceneMarkerData } from './InteractiveMarkers';
import { SceneFallback } from './scene-fallback';
import { cn } from '@/lib/utils';

export interface TimelineSceneProps {
  scenario: ScenarioDefinition;
  state: EngineFinancialState;
  currentMonth: number;
  currentStepIndex: number;
  stage: SimulationStage;
  className?: string;
}

const CAMERA_BY_MODE: Record<
  ScenarioDefinition['mode'],
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  cashflow: { pos: [0.4, 3.65, 7.6], look: [0, 0.55, 0] },
  debt: { pos: [-1.4, 3.9, 8.2], look: [0.25, 0.85, -0.25] },
  seasonal: { pos: [0.2, 4.15, 8.1], look: [0, 0.5, -0.25] },
  inflation: { pos: [0.55, 3.7, 8.1], look: [0.05, 0.9, 0.1] },
};

function buildMarkers(
  scenario: ScenarioDefinition,
  state: EngineFinancialState,
  currentMonth: number
): SceneMarkerData[] {
  if (scenario.mode === 'debt') {
    return [
      {
        id: 'debt-peak',
        label: 'Loan peak',
        value: formatPaiseINR(state.outstandingDebtPaise),
        note: state.defaultTriggered
          ? 'Missed-payment rule triggered. Late charges and compounding lifted the mountain.'
          : 'Height reflects remaining principal plus compounded interest and fees.',
        position: [0.45, 0.85, 0.45],
        tone: state.defaultTriggered ? 'risk' : 'caution',
      },
      {
        id: 'debt-cash',
        label: 'Cash coins',
        value: formatPaiseINR(state.availableCashPaise),
        note: 'Liquid rupees available before the next scheduled repayment.',
        position: [1.95, 0.35, 1.32],
        tone: 'brass',
      },
      {
        id: 'debt-fees',
        label: 'Interest + fees',
        value: formatPaiseINR(state.interestAccumulatedPaise + state.feesAccumulatedPaise),
        note: 'Cumulative borrowing cost added during this fictional run.',
        position: [-1.4, 0.45, 0.62],
        tone: 'risk',
      },
    ];
  }

  if (scenario.mode === 'seasonal') {
    const isLean = currentMonth === 3 || currentMonth === 4;
    return [
      {
        id: 'monsoon-basin',
        label: 'Emergency basin',
        value: formatPaiseINR(state.emergencyFundPaise),
        note: isLean
          ? 'Lean monsoon month: this reserve helps cover household essentials when work dips.'
          : 'Reservoir level grows as you build buffer before the lean months arrive.',
        position: [-0.25, 0.8, 1.35],
        tone: state.uncoveredShortfallPaise > 0 ? 'risk' : 'primary',
      },
      {
        id: 'monsoon-cash',
        label: 'Liquid cash',
        value: formatPaiseINR(state.availableCashPaise),
        note: 'Cash currently on hand to handle immediate bills.',
        position: [2.0, 1.15, 0.65],
        tone: 'brass',
      },
    ];
  }

  if (scenario.mode === 'inflation') {
    return [
      {
        id: 'inf-today',
        label: 'Today price',
        value: formatPaiseINR(scenario.assumptions.goalTargetAmount * 100),
        note: 'Starting target price before multi-year illustrative inflation.',
        position: [-1.35, 1.3, 0.55],
        tone: 'primary',
      },
      {
        id: 'inf-real',
        label: 'Purchasing power',
        value: formatPaiseINR(state.purchasingPowerPaise),
        note: 'What your saved rupees can still buy in today-equivalent terms.',
        position: [0, 1.6, 0.35],
        tone: 'brass',
      },
      {
        id: 'inf-future',
        label: 'Future cost',
        value: formatPaiseINR(state.futureGoalCostPaise),
        note: 'Projected target price after compounding illustrative inflation over time.',
        position: [1.45, 2.0, 0.55],
        tone: 'caution',
      },
    ];
  }

  const goalTarget = Math.max(1, state.goalTargetPaise || scenario.assumptions.goalTargetAmount * 100);
  return [
    {
      id: 'emergency-tank',
      label: 'Emergency tank',
      value: formatPaiseINR(state.emergencyFundPaise),
      note: 'Dedicated cushion kept separate from spending cash to soften surprises.',
      position: [-1.45, 1.55, 0.35],
      tone: state.uncoveredShortfallPaise > 0 ? 'caution' : 'primary',
    },
    {
      id: 'goal-tank',
      label: 'Course goal',
      value: `${formatPaiseINR(state.savingsPaise)} / ${formatPaiseINR(goalTarget)}`,
      note: 'Savings transferred toward the goal — transferred from cash, never double-counted.',
      position: [1.45, 1.55, 0.35],
      tone: 'brass',
    },
    {
      id: 'cash-coins',
      label: 'Available cash',
      value: formatPaiseINR(state.availableCashPaise),
      note: 'Spendable cash left after transfers, bills, and scripted events.',
      position: [0, 0.45, 1.35],
      tone: 'primary',
    },
  ];
}

export default function TimelineSceneClient({
  scenario,
  state,
  currentMonth,
  currentStepIndex,
  stage,
  className,
}: TimelineSceneProps) {
  const [activeMarkerId, setActiveMarkerId] = useState<string | null>(null);
  const cameraCfg = CAMERA_BY_MODE[scenario.mode];
  const isLeanSeason = scenario.mode === 'seasonal' && (currentMonth === 3 || currentMonth === 4);

  const markers = useMemo(
    () => buildMarkers(scenario, state, currentMonth),
    [scenario, state, currentMonth]
  );

  const activeMarker = markers.find((m) => m.id === activeMarkerId) ?? null;

  const cameraOffsetX = currentStepIndex * 0.14;
  const cameraPosition: [number, number, number] = [
    cameraCfg.pos[0] + (stage === 'COMPLETE' ? -0.35 : cameraOffsetX),
    cameraCfg.pos[1] + (stage === 'COMPLETE' ? 0.35 : 0),
    cameraCfg.pos[2] + (stage === 'COMPLETE' ? 0.55 : 0),
  ];

  const fallback = (
    <SceneFallback
      title={scenario.title}
      description="Interactive 3D view is unavailable on this device. All financial values and comparisons remain live in 2D mode."
      scenario={scenario}
      state={state}
      currentMonth={currentMonth}
    />
  );

  return (
    <div className={cn('space-y-3', className)}>
      <div className="relative h-[300px] w-full sm:h-[360px] lg:h-[400px]">
        <StoryCanvas
          ariaLabel={`Interactive 3D diorama for ${scenario.title}, Month ${currentMonth}`}
          initialCameraPosition={cameraPosition}
          fov={36}
          fallback={fallback}
          overlayCaption={`Month ${currentMonth} · Drag to orbit · Select a pin below`}
          testId="timeline-scene-canvas"
        >
          {({ isSoftwareGl, resetCounter }) => (
            <>
              <StoryEnvironment
                mood={scenario.mode}
                isLeanSeason={isLeanSeason}
                isSoftwareGl={isSoftwareGl}
              />
              <StoryCamera
                targetPosition={cameraPosition}
                lookAtTarget={cameraCfg.look}
                resetCounter={resetCounter}
                isSoftwareGl={isSoftwareGl}
                minDistance={5.2}
                maxDistance={13.5}
              />
              <AnimatedFinancialObjects
                scenario={scenario}
                state={state}
                currentMonth={currentMonth}
                currentStepIndex={currentStepIndex}
                isSoftwareGl={isSoftwareGl}
              />
              <InteractiveMarkers
                markers={markers}
                activeMarkerId={activeMarkerId}
                onSelect={setActiveMarkerId}
              />
            </>
          )}
        </StoryCanvas>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {markers.map((marker) => {
          const selected = marker.id === activeMarkerId;
          return (
            <button
              key={marker.id}
              type="button"
              onClick={() => setActiveMarkerId(selected ? null : marker.id)}
              aria-pressed={selected}
              className={cn(
                'inline-flex items-center gap-2 rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs transition-colors cursor-pointer',
                selected
                  ? 'border-[var(--color-dark)] bg-[var(--color-dark)] text-[#f2f7f5]'
                  : 'border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.78)] text-[var(--color-dark)] hover:bg-white'
              )}
            >
              <span className="font-medium">{marker.label}</span>
              <span
                className={cn(
                  'font-mono tabular-nums',
                  selected ? 'text-[#cfe3dc]' : 'text-[var(--color-ink-muted)]'
                )}
              >
                {marker.value}
              </span>
            </button>
          );
        })}
      </div>

      {activeMarker && (
        <div
          role="status"
          className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[rgba(255,255,255,0.88)] px-4 py-3 text-xs leading-relaxed text-[var(--color-ink-secondary)]"
        >
          <span className="font-semibold text-[var(--color-dark)]">
            {activeMarker.label} ({activeMarker.value}):{' '}
          </span>
          {activeMarker.note}
        </div>
      )}
    </div>
  );
}
