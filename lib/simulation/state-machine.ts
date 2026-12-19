import type {
  BranchComparisonMetric,
  BranchComparisonResult,
  ChoiceRecord,
  EngineFinancialState,
  FinancialLedgerEntry,
  ScenarioChoice,
  ScenarioDefinition,
  ScenarioEvent,
  ScenarioStep,
  SimulationResult,
  SimulationSession,
  TimelineSnapshot,
} from '@/types/scenario';
import {
  calculateInflationFutureCost,
  calculateMonthlyCashFlow,
  calculateMonthlyDebtStep,
  calculateRealPurchasingPower,
  transferBetweenBuckets,
} from './formulas';
import { clampNonNegative, toPaise } from './money';

export class SimulationValidationError extends Error {
  readonly code:
    | 'INVALID_SCENARIO'
    | 'INVALID_STEP'
    | 'INVALID_CHOICE'
    | 'DUPLICATE_CHOICE'
    | 'SCENARIO_COMPLETE';

  constructor(
    code:
      | 'INVALID_SCENARIO'
      | 'INVALID_STEP'
      | 'INVALID_CHOICE'
      | 'DUPLICATE_CHOICE'
      | 'SCENARIO_COMPLETE',
    message: string
  ) {
    super(message);
    this.name = 'SimulationValidationError';
    this.code = code;
  }
}

export function buildInitialFinancialState(
  scenario: ScenarioDefinition
): EngineFinancialState {
  const a = scenario.assumptions;
  const startingGoalPaise = toPaise(a.startingGoalBalance);
  const goalTargetPaise = toPaise(a.goalTargetAmount);
  const initialNominalForPower =
    scenario.mode === 'inflation'
      ? startingGoalPaise || toPaise(a.startingCashBalance)
      : toPaise(a.startingCashBalance + a.startingSavingsBuffer + a.startingGoalBalance);

  return {
    availableCashPaise: toPaise(a.startingCashBalance),
    savingsPaise: startingGoalPaise,
    emergencyFundPaise: toPaise(a.startingSavingsBuffer),
    outstandingDebtPaise: toPaise(a.startingDebtBalance),
    totalIncomePaise: 0,
    essentialExpensesPaise: 0,
    discretionaryExpensesPaise: 0,
    interestAccumulatedPaise: 0,
    feesAccumulatedPaise: 0,
    uncoveredShortfallPaise: 0,
    goalProgressPaise: startingGoalPaise,
    goalTargetPaise,
    purchasingPowerPaise: initialNominalForPower,
    futureGoalCostPaise: goalTargetPaise,
    effectiveInflationRatePct: a.annualInflationRatePct,
    effectiveHorizonMonths: a.horizonMonths,
    missedPaymentCount: 0,
    defaultTriggered: false,
  };
}

function makeSnapshot(
  monthIndex: number,
  label: string,
  state: EngineFinancialState,
  eventsTriggered: string[] = []
): TimelineSnapshot {
  const netLiquidityPaise =
    state.availableCashPaise +
    state.savingsPaise +
    state.emergencyFundPaise -
    state.outstandingDebtPaise;

  return {
    monthIndex,
    label,
    availableCashPaise: state.availableCashPaise,
    savingsPaise: state.savingsPaise,
    emergencyFundPaise: state.emergencyFundPaise,
    outstandingDebtPaise: state.outstandingDebtPaise,
    goalProgressPaise: state.goalProgressPaise,
    interestAccumulatedPaise: state.interestAccumulatedPaise,
    feesAccumulatedPaise: state.feesAccumulatedPaise,
    uncoveredShortfallPaise: state.uncoveredShortfallPaise,
    purchasingPowerPaise: state.purchasingPowerPaise,
    futureGoalCostPaise: state.futureGoalCostPaise,
    netLiquidityPaise,
    eventsTriggered,
  };
}

function getMonthlyIncomeForMonth(
  scenario: ScenarioDefinition,
  monthIndex: number
): number {
  const schedule = scenario.assumptions.monthlyIncomeSchedule;
  if (schedule && schedule.length > 0) {
    const idx = Math.max(0, Math.min(schedule.length - 1, monthIndex - 1));
    return toPaise(schedule[idx]);
  }
  return toPaise(scenario.assumptions.monthlyIncomeBase);
}

export function createSimulationSession(
  scenario: ScenarioDefinition,
  runId: string,
  nowIso: string = new Date().toISOString()
): SimulationSession {
  const initialState = buildInitialFinancialState(scenario);
  const initialSnapshot = makeSnapshot(0, 'Start', initialState);

  return {
    runId,
    scenarioId: scenario.id,
    scenarioSlug: scenario.slug,
    scenarioVersion: scenario.version,
    stage: 'INTRODUCTION',
    currentStepIndex: 0,
    currentMonth: 0,
    currentDiscretionaryMonthlyPaise: toPaise(scenario.assumptions.monthlyFlexibleExpenses),
    state: initialState,
    ledger: [],
    timeline: [initialSnapshot],
    choicesMade: [],
    eventsEncountered: [],
    seenIdempotencyKeys: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function validateChoiceSelection(
  scenario: ScenarioDefinition,
  session: SimulationSession,
  stepId: string,
  choiceId: string,
  idempotencyKey?: string
): { step: ScenarioStep; choice: ScenarioChoice } {
  if (session.scenarioId !== scenario.id) {
    throw new SimulationValidationError(
      'INVALID_SCENARIO',
      'Session does not match the requested scenario definition.'
    );
  }

  if (idempotencyKey && session.seenIdempotencyKeys.includes(idempotencyKey)) {
    throw new SimulationValidationError(
      'DUPLICATE_CHOICE',
      'This decision submission has already been processed.'
    );
  }

  if (session.currentStepIndex >= scenario.steps.length || session.stage === 'COMPLETE') {
    throw new SimulationValidationError(
      'SCENARIO_COMPLETE',
      'This simulation run has already finished.'
    );
  }

  const expectedStep = scenario.steps[session.currentStepIndex];
  if (expectedStep.id !== stepId) {
    throw new SimulationValidationError(
      'INVALID_STEP',
      `Expected step "${expectedStep.id}", received "${stepId}".`
    );
  }

  const choice = expectedStep.choices.find((item) => item.id === choiceId);
  if (!choice) {
    throw new SimulationValidationError(
      'INVALID_CHOICE',
      `Choice "${choiceId}" is not valid for step "${stepId}".`
    );
  }

  return { step: expectedStep, choice };
}

function appendLedger(
  ledger: FinancialLedgerEntry[],
  monthIndex: number,
  stepId: string,
  category: FinancialLedgerEntry['category'],
  label: string,
  amountPaise: number,
  availableCashAfterPaise: number,
  note?: string
) {
  if (amountPaise === 0) return;
  ledger.push({
    id: `${stepId}-m${monthIndex}-${ledger.length + 1}`,
    monthIndex,
    stepId,
    category,
    label,
    amountPaise: Math.round(amountPaise),
    availableCashAfterPaise: Math.round(availableCashAfterPaise),
    note,
  });
}

function applyReserveDrawdownForShortfall(
  state: EngineFinancialState,
  shortfallPaise: number,
  ledger: FinancialLedgerEntry[],
  monthIndex: number,
  stepId: string,
  autoUseReserves: boolean
): number {
  let remaining = clampNonNegative(shortfallPaise);
  if (remaining === 0) return 0;

  if (autoUseReserves) {
    // Emergency fund first
    if (state.emergencyFundPaise > 0 && remaining > 0) {
      const fromEmergency = transferBetweenBuckets(
        state.emergencyFundPaise,
        state.availableCashPaise,
        remaining
      );
      state.emergencyFundPaise = fromEmergency.sourceAfterPaise;
      remaining -= fromEmergency.transferredPaise;
      appendLedger(
        ledger,
        monthIndex,
        stepId,
        'emergency_transfer',
        'Emergency fund drawdown to cover shortfall',
        fromEmergency.transferredPaise,
        state.availableCashPaise,
        'Automatic liquidity bridge (prevents negative cash)'
      );
    }

    // Savings/goal second
    if (state.savingsPaise > 0 && remaining > 0) {
      const fromSavings = transferBetweenBuckets(
        state.savingsPaise,
        state.availableCashPaise,
        remaining
      );
      state.savingsPaise = fromSavings.sourceAfterPaise;
      state.goalProgressPaise = state.savingsPaise;
      remaining -= fromSavings.transferredPaise;
      appendLedger(
        ledger,
        monthIndex,
        stepId,
        'savings_transfer',
        'Savings drawdown to cover remaining shortfall',
        fromSavings.transferredPaise,
        state.availableCashPaise,
        'Used goal savings to stay solvent'
      );
    }
  }

  if (remaining > 0) {
    state.uncoveredShortfallPaise += remaining;
    appendLedger(
      ledger,
      monthIndex,
      stepId,
      'shortfall',
      'Uncovered cash shortfall',
      -remaining,
      state.availableCashPaise,
      'Available cash is clamped at ₹0; unpaid gap tracked separately'
    );
  }

  return remaining;
}

/**
 * Pure deterministic transition: validates the chosen option against the canonical
 * scenario definition, computes cash flow, bucket transfers, debt interest, fees,
 * events, and inflation purchasing power in integer paise, and returns a new session.
 */
export function applyChoiceAndAdvance(
  scenario: ScenarioDefinition,
  currentSession: SimulationSession,
  stepId: string,
  choiceId: string,
  idempotencyKey?: string,
  nowIso: string = new Date().toISOString()
): SimulationSession {
  const { step, choice } = validateChoiceSelection(
    scenario,
    currentSession,
    stepId,
    choiceId,
    idempotencyKey
  );

  // Clone mutable structures cleanly so the prior session stays immutable
  const state: EngineFinancialState = { ...currentSession.state };
  const ledger: FinancialLedgerEntry[] = [...currentSession.ledger];
  const timeline: TimelineSnapshot[] = [...currentSession.timeline];
  const choicesMade: ChoiceRecord[] = [...currentSession.choicesMade];
  const eventsEncountered: ScenarioEvent[] = [...currentSession.eventsEncountered];
  const seenKeys = idempotencyKey
    ? [...currentSession.seenIdempotencyKeys, idempotencyKey]
    : [...currentSession.seenIdempotencyKeys];

  const effect = choice.effect;
  const startMonth = currentSession.currentMonth;
  let discretionaryMonthlyPaise = currentSession.currentDiscretionaryMonthlyPaise;

  if (typeof effect.discretionaryMonthlyOverrideInr === 'number') {
    discretionaryMonthlyPaise = clampNonNegative(
      toPaise(effect.discretionaryMonthlyOverrideInr)
    );
  } else if (typeof effect.discretionaryMonthlyDeltaInr === 'number') {
    discretionaryMonthlyPaise = clampNonNegative(
      discretionaryMonthlyPaise + toPaise(effect.discretionaryMonthlyDeltaInr)
    );
  }

  const triggeredTitles: string[] = [];

  if (scenario.mode === 'inflation') {
    const horizonMonths =
      effect.comparisonHorizonMonths ?? state.effectiveHorizonMonths;
    const ratePct =
      effect.comparisonInflationRatePct ?? state.effectiveInflationRatePct;
    state.effectiveHorizonMonths = horizonMonths;
    state.effectiveInflationRatePct = ratePct;

    const baseTargetPaise = toPaise(scenario.assumptions.goalTargetAmount);
    const futureCostPaise = calculateInflationFutureCost(
      baseTargetPaise,
      ratePct,
      horizonMonths
    );
    const realPowerPaise = calculateRealPurchasingPower(
      state.savingsPaise,
      ratePct,
      horizonMonths / 12
    );

    state.futureGoalCostPaise = futureCostPaise;
    state.purchasingPowerPaise = realPowerPaise;

    if (effect.goalTargetAdjustToInflation) {
      const gap = Math.max(0, futureCostPaise - state.savingsPaise);
      if (gap > 0) {
        const added = Math.min(state.availableCashPaise, gap);
        if (added > 0) {
          state.availableCashPaise -= added;
          state.savingsPaise += added;
          state.goalProgressPaise = state.savingsPaise;
          appendLedger(
            ledger,
            horizonMonths,
            step.id,
            'goal_transfer',
            'Inflation-adjusted goal top-up',
            -added,
            state.availableCashPaise,
            'Transferred from cash toward higher future price'
          );
        } else {
          // Track updated higher goal target directly for educational comparison
          state.goalTargetPaise = futureCostPaise;
        }
        state.goalTargetPaise = futureCostPaise;
        state.purchasingPowerPaise = calculateRealPurchasingPower(
          state.savingsPaise,
          ratePct,
          horizonMonths / 12
        );
      }
    }

    for (const evt of step.scheduledEvents) {
      eventsEncountered.push(evt);
      triggeredTitles.push(evt.title);
      appendLedger(
        ledger,
        horizonMonths,
        step.id,
        'inflation_comparison',
        evt.title,
        futureCostPaise - baseTargetPaise,
        state.availableCashPaise,
        `Illustrative ${ratePct}%/yr over ${(horizonMonths / 12).toFixed(1)} years`
      );
    }

    const yearsLabel = horizonMonths % 12 === 0
      ? `Year ${horizonMonths / 12}`
      : `Month ${horizonMonths}`;

    timeline.push(makeSnapshot(horizonMonths, yearsLabel, state, triggeredTitles));

    const record: ChoiceRecord = {
      stepId: step.id,
      stepTitle: step.title,
      choiceId: choice.id,
      choiceTitle: choice.title,
      idempotencyKey: idempotencyKey ?? `${currentSession.runId}-${step.id}`,
      monthStart: startMonth,
      monthEnd: horizonMonths,
      consequenceSummary: effect.consequenceSummary,
      eventsTriggered: triggeredTitles,
      stateAfter: { ...state },
    };
    choicesMade.push(record);

    const nextStepIndex = currentSession.currentStepIndex + 1;
    const isComplete = nextStepIndex >= scenario.steps.length;

    return {
      ...currentSession,
      stage: isComplete ? 'COMPLETE' : 'CONSEQUENCES',
      currentStepIndex: nextStepIndex,
      currentMonth: horizonMonths,
      currentDiscretionaryMonthlyPaise: discretionaryMonthlyPaise,
      state,
      ledger,
      timeline,
      choicesMade,
      eventsEncountered,
      seenIdempotencyKeys: seenKeys,
      updatedAt: nowIso,
    };
  }

  // Standard monthly deterministic simulation (cashflow, debt, seasonal)
  const monthsToAdvance = Math.max(1, effect.monthsToAdvance ?? 1);
  let monthCursor = startMonth;

  for (let i = 0; i < monthsToAdvance; i++) {
    monthCursor += 1;
    const monthEvents: string[] = [];

    const baseIncomePaise = getMonthlyIncomeForMonth(scenario, monthCursor);
    const bonusIncomePaise = i === 0 ? toPaise(effect.oneTimeBonusIncomeInr ?? 0) : 0;
    const incomePaise = baseIncomePaise + bonusIncomePaise;
    const essentialPaise = toPaise(scenario.assumptions.monthlyEssentialExpenses);
    const oneTimeSpendPaise = i === 0 ? toPaise(effect.oneTimeDiscretionarySpendInr ?? 0) : 0;
    const discretionaryPaise = discretionaryMonthlyPaise + oneTimeSpendPaise;

    // One-time transfers/drawdowns apply in the first month of this step
    const drawEmergencyReq = i === 0 ? toPaise(effect.drawFromEmergencyInr ?? 0) : 0;
    const drawSavingsReq = i === 0 ? toPaise(effect.drawFromSavingsInr ?? 0) : 0;
    const saveEmergencyReq = i === 0 ? toPaise(effect.transferToEmergencyInr ?? 0) : 0;
    const saveGoalReq = i === 0 ? toPaise(effect.transferToSavingsInr ?? 0) : 0;

    // Compute incoming drawdowns from reserves FIRST (no money created!)
    let drawnFromReservesPaise = 0;
    if (drawEmergencyReq > 0) {
      const draw = transferBetweenBuckets(
        state.emergencyFundPaise,
        state.availableCashPaise,
        drawEmergencyReq
      );
      state.emergencyFundPaise = draw.sourceAfterPaise;
      drawnFromReservesPaise += draw.transferredPaise;
      appendLedger(
        ledger,
        monthCursor,
        step.id,
        'emergency_transfer',
        'Transferred from emergency fund to cash',
        draw.transferredPaise,
        state.availableCashPaise + drawnFromReservesPaise
      );
    }

    if (drawSavingsReq > 0) {
      const draw = transferBetweenBuckets(
        state.savingsPaise,
        state.availableCashPaise,
        drawSavingsReq
      );
      state.savingsPaise = draw.sourceAfterPaise;
      state.goalProgressPaise = state.savingsPaise;
      drawnFromReservesPaise += draw.transferredPaise;
      appendLedger(
        ledger,
        monthCursor,
        step.id,
        'savings_transfer',
        'Transferred from goal savings to cash',
        draw.transferredPaise,
        state.availableCashPaise + drawnFromReservesPaise
      );
    }

    // Debt step (if scenario carries debt or user pays debt)
    let debtPaymentAppliedPaise = 0;
    let feeAppliedThisMonthPaise = 0;
    if (state.outstandingDebtPaise > 0) {
      const missedThisMonth = Boolean(effect.missedDebtPayment && i === 0);
      const feeThisMonth = missedThisMonth
        ? toPaise(scenario.assumptions.lateFeeAmount)
        : 0;
      const intendedRepayment = missedThisMonth
        ? 0
        : toPaise(effect.monthlyDebtPaymentInr ?? 0);

      const debtOutcome = calculateMonthlyDebtStep({
        previousBalancePaise: state.outstandingDebtPaise,
        annualInterestRatePct: scenario.assumptions.annualInterestRatePct,
        feePaise: feeThisMonth,
        intendedRepaymentPaise: intendedRepayment,
      });

      // Only pay what is actually funded by cash + income - essentials - discretionary
      const maxCashForDebt = Math.max(
        0,
        state.availableCashPaise +
          incomePaise +
          drawnFromReservesPaise -
          essentialPaise -
          discretionaryPaise
      );
      const fundedRepayment = Math.min(debtOutcome.actualRepaymentPaise, maxCashForDebt);

      state.interestAccumulatedPaise += debtOutcome.interestChargedPaise;
      state.feesAccumulatedPaise += debtOutcome.feeAppliedPaise;
      feeAppliedThisMonthPaise = debtOutcome.feeAppliedPaise;
      debtPaymentAppliedPaise = fundedRepayment;
      state.outstandingDebtPaise = Math.max(
        0,
        debtOutcome.balanceAfterInterestPaise + debtOutcome.feeAppliedPaise - fundedRepayment
      );

      if (missedThisMonth) {
        state.missedPaymentCount += 1;
        if (
          scenario.assumptions.defaultMissedPaymentThreshold > 0 &&
          state.missedPaymentCount >= scenario.assumptions.defaultMissedPaymentThreshold
        ) {
          state.defaultTriggered = true;
        }
      }

      if (debtOutcome.interestChargedPaise > 0) {
        appendLedger(
          ledger,
          monthCursor,
          step.id,
          'interest_charge',
          `Illustrative monthly interest (${scenario.assumptions.annualInterestRatePct}%/yr ÷ 12)`,
          -debtOutcome.interestChargedPaise,
          state.availableCashPaise,
          'Added to fictional outstanding debt balance'
        );
      }

      if (feeAppliedThisMonthPaise > 0) {
        appendLedger(
          ledger,
          monthCursor,
          step.id,
          'late_fee',
          'Hypothetical missed-payment late fee',
          -feeAppliedThisMonthPaise,
          state.availableCashPaise,
          'Added to fictional debt balance per scenario rule'
        );
      }
    }

    // Regular cash flow before new outgoing savings transfers
    const coreCashFlow = calculateMonthlyCashFlow({
      openingCashPaise: state.availableCashPaise,
      incomePaise,
      essentialExpensesPaise: essentialPaise,
      discretionaryExpensesPaise: discretionaryPaise,
      debtPaymentPaise: debtPaymentAppliedPaise,
      feesPaise: 0, // Late fees are added to debt balance above (never double-counted!)
      transferToSavingsPaise: 0,
      transferFromSavingsPaise: drawnFromReservesPaise,
    });

    state.availableCashPaise = coreCashFlow.closingCashPaise;
    state.totalIncomePaise += incomePaise;
    state.essentialExpensesPaise += essentialPaise;
    state.discretionaryExpensesPaise += discretionaryPaise;

    appendLedger(ledger, monthCursor, step.id, 'income', `Month ${monthCursor} income`, incomePaise, state.availableCashPaise);
    if (essentialPaise > 0) {
      appendLedger(ledger, monthCursor, step.id, 'essential_expense', 'Essential living expenses', -essentialPaise, state.availableCashPaise);
    }
    if (discretionaryPaise > 0) {
      appendLedger(ledger, monthCursor, step.id, 'discretionary_expense', 'Discretionary spending', -discretionaryPaise, state.availableCashPaise);
    }
    if (debtPaymentAppliedPaise > 0) {
      appendLedger(ledger, monthCursor, step.id, 'debt_payment', 'Debt repayment', -debtPaymentAppliedPaise, state.availableCashPaise);
    }

    if (coreCashFlow.uncoveredShortfallPaise > 0) {
      applyReserveDrawdownForShortfall(
        state,
        coreCashFlow.uncoveredShortfallPaise,
        ledger,
        monthCursor,
        step.id,
        Boolean(effect.autoCoverShortfallFromReserves)
      );
    }

    // Outgoing transfers into emergency fund and savings/goal (capped to available cash!)
    if (saveEmergencyReq > 0 && state.availableCashPaise > 0) {
      const toEmerg = transferBetweenBuckets(
        state.availableCashPaise,
        state.emergencyFundPaise,
        saveEmergencyReq
      );
      state.availableCashPaise = toEmerg.sourceAfterPaise;
      state.emergencyFundPaise = toEmerg.destinationAfterPaise;
      appendLedger(
        ledger,
        monthCursor,
        step.id,
        'emergency_transfer',
        'Allocated to emergency fund',
        -toEmerg.transferredPaise,
        state.availableCashPaise,
        'Transfer between categories — no money created'
      );
    }

    if (saveGoalReq > 0 && state.availableCashPaise > 0) {
      const toGoal = transferBetweenBuckets(
        state.availableCashPaise,
        state.savingsPaise,
        saveGoalReq
      );
      state.availableCashPaise = toGoal.sourceAfterPaise;
      state.savingsPaise = toGoal.destinationAfterPaise;
      state.goalProgressPaise = state.savingsPaise;
      appendLedger(
        ledger,
        monthCursor,
        step.id,
        'goal_transfer',
        'Allocated to savings / goal',
        -toGoal.transferredPaise,
        state.availableCashPaise,
        'Transfer between categories — no money created'
      );
    }

    // Scheduled events occurring on this exact month (or attached to this step)
    const matchingEvents = step.scheduledEvents.filter(
      (evt) => evt.monthIndex === monthCursor
    );
    for (const evt of matchingEvents) {
      eventsEncountered.push(evt);
      monthEvents.push(evt.title);
      triggeredTitles.push(evt.title);

      if (evt.action === 'deduct_cash_with_shortfall' && evt.amountInr > 0) {
        const expensePaise = toPaise(evt.amountInr);
        const evtOutcome = calculateMonthlyCashFlow({
          openingCashPaise: state.availableCashPaise,
          incomePaise: 0,
          essentialExpensesPaise: expensePaise,
          discretionaryExpensesPaise: 0,
        });
        state.availableCashPaise = evtOutcome.closingCashPaise;
        state.essentialExpensesPaise += expensePaise;
        appendLedger(
          ledger,
          monthCursor,
          step.id,
          'emergency_expense',
          evt.title,
          -expensePaise,
          state.availableCashPaise,
          evt.description
        );

        if (evtOutcome.uncoveredShortfallPaise > 0) {
          applyReserveDrawdownForShortfall(
            state,
            evtOutcome.uncoveredShortfallPaise,
            ledger,
            monthCursor,
            step.id,
            Boolean(effect.autoCoverShortfallFromReserves)
          );
        }
      } else if (evt.action === 'update_inflation_rate') {
        state.effectiveInflationRatePct = evt.amountInr;
      }
    }

    // Update purchasing power & future goal cost metrics
    const inflationPct = state.effectiveInflationRatePct;
    const totalLiquidAndSavings =
      state.availableCashPaise + state.emergencyFundPaise + state.savingsPaise;
    state.purchasingPowerPaise =
      inflationPct > 0
        ? calculateRealPurchasingPower(totalLiquidAndSavings, inflationPct, monthCursor / 12)
        : totalLiquidAndSavings;

    if (scenario.assumptions.goalTargetAmount > 0) {
      state.futureGoalCostPaise =
        inflationPct > 0
          ? calculateInflationFutureCost(
              toPaise(scenario.assumptions.goalTargetAmount),
              inflationPct,
              monthCursor
            )
          : toPaise(scenario.assumptions.goalTargetAmount);
    }

    timeline.push(
      makeSnapshot(monthCursor, `Month ${monthCursor}`, state, monthEvents)
    );
  }

  const record: ChoiceRecord = {
    stepId: step.id,
    stepTitle: step.title,
    choiceId: choice.id,
    choiceTitle: choice.title,
    idempotencyKey: idempotencyKey ?? `${currentSession.runId}-${step.id}`,
    monthStart: startMonth,
    monthEnd: monthCursor,
    consequenceSummary: effect.consequenceSummary,
    eventsTriggered: triggeredTitles,
    stateAfter: { ...state },
  };
  choicesMade.push(record);

  const nextStepIndex = currentSession.currentStepIndex + 1;
  const isComplete = nextStepIndex >= scenario.steps.length;

  return {
    ...currentSession,
    stage: isComplete ? 'COMPLETE' : 'CONSEQUENCES',
    currentStepIndex: nextStepIndex,
    currentMonth: monthCursor,
    currentDiscretionaryMonthlyPaise: discretionaryMonthlyPaise,
    state,
    ledger,
    timeline,
    choicesMade,
    eventsEncountered,
    seenIdempotencyKeys: seenKeys,
    updatedAt: nowIso,
  };
}

export function buildSimulationResult(
  scenario: ScenarioDefinition,
  session: SimulationSession,
  calculatedAt: string = new Date().toISOString()
): SimulationResult {
  return {
    scenarioId: scenario.id,
    scenarioSlug: scenario.slug,
    scenarioVersion: scenario.version,
    finalState: { ...session.state },
    timeline: [...session.timeline],
    ledger: [...session.ledger],
    choicesMade: [...session.choicesMade],
    selectedChoiceIds: session.choicesMade.map((c) => c.choiceId),
    eventsEncountered: [...session.eventsEncountered],
    debrief: scenario.debrief,
    calculatedDeterministically: true,
    calculatedAt,
  };
}

/**
 * Replays an entire decision path from scratch using deterministic engine rules.
 * Used for comparative branch analysis and unit tests.
 */
export function simulateFullPath(
  scenario: ScenarioDefinition,
  choiceIds: string[],
  runId: string = `sim-${scenario.slug}`,
  nowIso: string = new Date().toISOString()
): SimulationResult {
  if (choiceIds.length !== scenario.steps.length) {
    throw new SimulationValidationError(
      'INVALID_CHOICE',
      `Expected ${scenario.steps.length} choice(s) for "${scenario.slug}", received ${choiceIds.length}.`
    );
  }

  let session = createSimulationSession(scenario, runId, nowIso);
  scenario.steps.forEach((step, idx) => {
    session = applyChoiceAndAdvance(
      scenario,
      session,
      step.id,
      choiceIds[idx],
      `${runId}-step-${idx + 1}`,
      nowIso
    );
  });

  return buildSimulationResult(scenario, session, nowIso);
}

/**
 * Produces a neutral trade-off comparison between two deterministic paths
 * without declaring any fictional path universally "correct".
 */
export function compareSimulationOutcomes(
  scenario: ScenarioDefinition,
  baseline: SimulationResult,
  alternative: SimulationResult
): BranchComparisonResult {
  const b = baseline.finalState;
  const a = alternative.finalState;

  const metrics: BranchComparisonMetric[] = [
    {
      key: 'availableCashPaise',
      label: 'Final available cash',
      baselinePaise: b.availableCashPaise,
      alternativePaise: a.availableCashPaise,
      deltaPaise: a.availableCashPaise - b.availableCashPaise,
      tradeOffNote: 'Higher cash improves immediate flexibility, though it may slow debt payoff or goal transfers.',
    },
    {
      key: 'emergencyFundPaise',
      label: 'Emergency fund',
      baselinePaise: b.emergencyFundPaise,
      alternativePaise: a.emergencyFundPaise,
      deltaPaise: a.emergencyFundPaise - b.emergencyFundPaise,
      tradeOffNote: 'A larger reserve absorbs surprise bills or lean months without forcing shortfalls.',
    },
    {
      key: 'savingsPaise',
      label: 'Savings / goal progress',
      baselinePaise: b.savingsPaise,
      alternativePaise: a.savingsPaise,
      deltaPaise: a.savingsPaise - b.savingsPaise,
      tradeOffNote: 'Reflects progress toward planned fictional goals before adjusting for price growth.',
    },
    {
      key: 'outstandingDebtPaise',
      label: 'Outstanding debt',
      baselinePaise: b.outstandingDebtPaise,
      alternativePaise: a.outstandingDebtPaise,
      deltaPaise: a.outstandingDebtPaise - b.outstandingDebtPaise,
      tradeOffNote: 'Lower remaining obligations reduce future illustrative interest exposure.',
    },
    {
      key: 'interestAccumulatedPaise',
      label: 'Illustrative interest accrued',
      baselinePaise: b.interestAccumulatedPaise,
      alternativePaise: a.interestAccumulatedPaise,
      deltaPaise: a.interestAccumulatedPaise - b.interestAccumulatedPaise,
      tradeOffNote: 'Derived from the scenario’s example monthly compounding rate.',
    },
    {
      key: 'feesAccumulatedPaise',
      label: 'Hypothetical fees',
      baselinePaise: b.feesAccumulatedPaise,
      alternativePaise: a.feesAccumulatedPaise,
      deltaPaise: a.feesAccumulatedPaise - b.feesAccumulatedPaise,
      tradeOffNote: 'Triggered only when a scripted missed-payment rule applies.',
    },
    {
      key: 'uncoveredShortfallPaise',
      label: 'Uncovered shortfall',
      baselinePaise: b.uncoveredShortfallPaise,
      alternativePaise: a.uncoveredShortfallPaise,
      deltaPaise: a.uncoveredShortfallPaise - b.uncoveredShortfallPaise,
      tradeOffNote: 'Unfunded expense gaps tracked separately so cash never drops below ₹0.',
    },
    {
      key: 'purchasingPowerPaise',
      label: 'Real purchasing power',
      baselinePaise: b.purchasingPowerPaise,
      alternativePaise: a.purchasingPowerPaise,
      deltaPaise: a.purchasingPowerPaise - b.purchasingPowerPaise,
      tradeOffNote: 'Adjusted using the scenario’s illustrative annual inflation rate.',
    },
  ];

  return {
    scenarioSlug: scenario.slug,
    scenarioVersion: scenario.version,
    baselineChoices: baseline.choicesMade.map((c) => ({
      stepId: c.stepId,
      choiceTitle: c.choiceTitle,
    })),
    alternativeChoices: alternative.choicesMade.map((c) => ({
      stepId: c.stepId,
      choiceTitle: c.choiceTitle,
    })),
    metrics,
    neutralSummary:
      'Each path balances liquidity, cost, resilience, and goal timing differently. No single fictional path fits every real-life situation.',
    disclaimer:
      'SIMULATION — FICTIONAL EXAMPLES — NO REAL MONEY. Illustrative comparison only, not financial advice.',
  };
}
