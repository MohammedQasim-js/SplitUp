import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChoiceAndAdvance,
  calculateGoalProgressPct,
  calculateInflationFutureCost,
  calculateMonthlyCashFlow,
  calculateMonthlyDebtStep,
  calculateRealPurchasingPower,
  compareSimulationOutcomes,
  createSimulationSession,
  formatPaiseINR,
  simulateFullPath,
  SimulationValidationError,
  toPaise,
  transferBetweenBuckets,
  validateChoiceSelection,
} from '../lib/simulation';
import { getScenarioBySlug } from '../features/stories/data';

test('integer-paise Indian Rupee formatting handles thousands, lakhs, and negatives', () => {
  assert.equal(formatPaiseINR(toPaise(4000)), '₹4,000');
  assert.equal(formatPaiseINR(toPaise(12500)), '₹12,500');
  assert.equal(formatPaiseINR(toPaise(125000)), '₹1,25,000');
  assert.equal(formatPaiseINR(-toPaise(5200)), '-₹5,200');
  assert.equal(formatPaiseINR(toPaise(150.5), { showDecimals: true }), '₹150.50');
});

test('cash flow formula calculates closing cash accurately without floating-point drift', () => {
  const outcome = calculateMonthlyCashFlow({
    openingCashPaise: toPaise(6500),
    incomePaise: toPaise(24000),
    essentialExpensesPaise: toPaise(20000),
    discretionaryExpensesPaise: toPaise(1000),
    debtPaymentPaise: toPaise(1500),
    feesPaise: toPaise(500),
    transferToSavingsPaise: toPaise(2000),
    transferFromSavingsPaise: toPaise(500),
  });
  assert.equal(outcome.closingCashPaise, toPaise(6000));
  assert.equal(outcome.uncoveredShortfallPaise, 0);
});

test('negative cash prevention clamps closing cash to ₹0 and reports shortfall', () => {
  const outcome = calculateMonthlyCashFlow({
    openingCashPaise: toPaise(1000),
    incomePaise: 0,
    essentialExpensesPaise: toPaise(5200),
    discretionaryExpensesPaise: toPaise(500),
  });
  assert.equal(outcome.closingCashPaise, 0);
  assert.equal(outcome.uncoveredShortfallPaise, toPaise(4700));
});

test('savings bucket transfers conserve total money and never double-count', () => {
  const beforeTotal = toPaise(5000) + toPaise(2500);
  const transfer = transferBetweenBuckets(toPaise(5000), toPaise(2500), toPaise(3000));
  assert.equal(transfer.transferredPaise, toPaise(3000));
  assert.equal(transfer.sourceAfterPaise, toPaise(2000));
  assert.equal(transfer.destinationAfterPaise, toPaise(5500));
  assert.equal(transfer.sourceAfterPaise + transfer.destinationAfterPaise, beforeTotal);

  // Insufficient funds cap transfer to available source balance
  const capped = transferBetweenBuckets(toPaise(1200), toPaise(500), toPaise(4000));
  assert.equal(capped.transferredPaise, toPaise(1200));
  assert.equal(capped.sourceAfterPaise, 0);
  assert.equal(capped.destinationAfterPaise, toPaise(1700));
});

test('monthly debt compounding interest, fees, and repayment follow exact formula', () => {
  // ₹12,000 at 24% annual nominal (2%/month) = ₹12,240 before fees/repayment
  const step = calculateMonthlyDebtStep({
    previousBalancePaise: toPaise(12000),
    annualInterestRatePct: 24,
    feePaise: toPaise(500),
    intendedRepaymentPaise: toPaise(2000),
  });
  assert.equal(step.balanceAfterInterestPaise, toPaise(12240));
  assert.equal(step.interestChargedPaise, toPaise(240));
  assert.equal(step.feeAppliedPaise, toPaise(500));
  assert.equal(step.actualRepaymentPaise, toPaise(2000));
  assert.equal(step.closingDebtBalancePaise, toPaise(10740));

  // Overpayment never pushes debt below ₹0
  const payoff = calculateMonthlyDebtStep({
    previousBalancePaise: toPaise(1000),
    annualInterestRatePct: 24,
    feePaise: 0,
    intendedRepaymentPaise: toPaise(5000),
  });
  assert.equal(payoff.closingDebtBalancePaise, 0);
  assert.equal(payoff.actualRepaymentPaise, toPaise(1020));
});

test('inflation future price and real purchasing power match mathematical expectations', () => {
  const future5Yr = calculateInflationFutureCost(toPaise(20000), 6, 60);
  // 20000 * (1.06)^5 = 26764.51...
  assert.equal(Math.round(future5Yr / 100), 26765);

  const real5Yr = calculateRealPurchasingPower(toPaise(20000), 6, 5);
  // 20000 / (1.06)^5 = 14945.16...
  assert.equal(Math.round(real5Yr / 100), 14945);

  assert.equal(calculateGoalProgressPct(toPaise(7500), toPaise(15000)), 50);
  assert.equal(calculateGoalProgressPct(toPaise(20000), toPaise(15000)), 100);
});

test('zero income and large expenses keep available cash non-negative and record shortfall', () => {
  const outcome = calculateMonthlyCashFlow({
    openingCashPaise: toPaise(3000),
    incomePaise: 0,
    essentialExpensesPaise: toPaise(18500),
    discretionaryExpensesPaise: toPaise(2000),
  });
  assert.equal(outcome.closingCashPaise, 0);
  assert.equal(outcome.uncoveredShortfallPaise, toPaise(17500));
});

test('invalid scenario IDs, invalid choice IDs, and duplicate submissions are rejected', () => {
  const story = getScenarioBySlug('the-4000-choice')!;
  const otherStory = getScenarioBySlug('the-cost-of-waiting')!;
  const session = createSimulationSession(story, 'run-test-1');

  assert.throws(
    () => validateChoiceSelection(otherStory, session, 's1-allocate-surplus', 's1-emergency-first'),
    (err: unknown) => err instanceof SimulationValidationError && err.code === 'INVALID_SCENARIO'
  );

  assert.throws(
    () => validateChoiceSelection(story, session, 's1-allocate-surplus', 'non-existent-choice'),
    (err: unknown) => err instanceof SimulationValidationError && err.code === 'INVALID_CHOICE'
  );

  const afterFirst = applyChoiceAndAdvance(
    story,
    session,
    's1-allocate-surplus',
    's1-emergency-first',
    'idem-1'
  );

  assert.throws(
    () =>
      applyChoiceAndAdvance(
        story,
        afterFirst,
        's1-allocate-surplus',
        's1-emergency-first',
        'idem-1'
      ),
    (err: unknown) => err instanceof SimulationValidationError && err.code === 'DUPLICATE_CHOICE'
  );
});

test('Story 2 default rule triggers after 2 missed payments with fees and higher debt', () => {
  const story = getScenarioBySlug('the-cost-of-waiting')!;
  const earlyPath = simulateFullPath(story, [
    's2-early-strong',
    's2-mid-accelerate',
    's2-bonus-debt',
  ]);
  const delayedPath = simulateFullPath(story, [
    's2-delay-first',
    's2-mid-miss',
    's2-bonus-spend',
  ]);

  assert.equal(earlyPath.finalState.missedPaymentCount, 0);
  assert.equal(earlyPath.finalState.defaultTriggered, false);
  assert.equal(earlyPath.finalState.feesAccumulatedPaise, 0);

  assert.equal(delayedPath.finalState.missedPaymentCount, 2);
  assert.equal(delayedPath.finalState.defaultTriggered, true);
  assert.equal(delayedPath.finalState.feesAccumulatedPaise, toPaise(1000));
  assert.ok(
    delayedPath.finalState.interestAccumulatedPaise >
      earlyPath.finalState.interestAccumulatedPaise
  );
  assert.ok(
    delayedPath.finalState.outstandingDebtPaise >
      earlyPath.finalState.outstandingDebtPaise
  );
});

test('Story 3 monsoon dip handles shortfall when reserves are withheld vs buffered', () => {
  const story = getScenarioBySlug('uneven-monsoon-months')!;
  const resilient = simulateFullPath(story, [
    's3-bank-peak',
    's3-repair-cash',
    's3-lean-trim',
    's3-recover-rebuild',
  ]);
  const unbuffered = simulateFullPath(story, [
    's3-spend-peak',
    's3-repair-buffer',
    's3-lean-no-draw',
    's3-recover-spend',
  ]);

  assert.equal(resilient.finalState.uncoveredShortfallPaise, 0);
  assert.equal(resilient.timeline.length, 7); // Start + 6 months
  assert.ok(resilient.finalState.availableCashPaise >= 0);

  assert.ok(unbuffered.finalState.uncoveredShortfallPaise > 0);
  assert.ok(unbuffered.finalState.availableCashPaise >= 0);
});

test('story replay is deterministic and branch comparison calculates neutral deltas', () => {
  const story = getScenarioBySlug('the-4000-choice')!;
  const runA = simulateFullPath(
    story,
    ['s1-emergency-first', 's1-repair-from-emergency', 's1-finish-rebuild-buffer'],
    'replay-a',
    '2026-12-19T00:00:00.000Z'
  );
  const runARepeat = simulateFullPath(
    story,
    ['s1-emergency-first', 's1-repair-from-emergency', 's1-finish-rebuild-buffer'],
    'replay-a',
    '2026-12-19T00:00:00.000Z'
  );
  assert.deepEqual(runA.finalState, runARepeat.finalState);

  const runB = simulateFullPath(
    story,
    ['s1-discretionary-first', 's1-repair-from-goal', 's1-finish-flexible'],
    'replay-b',
    '2026-12-19T00:00:00.000Z'
  );
  const comparison = compareSimulationOutcomes(story, runA, runB);
  assert.equal(comparison.metrics.length, 8);
  const emergencyMetric = comparison.metrics.find((m) => m.key === 'emergencyFundPaise')!;
  assert.equal(
    emergencyMetric.deltaPaise,
    runB.finalState.emergencyFundPaise - runA.finalState.emergencyFundPaise
  );
  assert.ok(comparison.disclaimer.includes('SIMULATION'));
});

test('Story 4 inflation horizons and rates produce consistent future prices', () => {
  const story = getScenarioBySlug('tomorrow-costs-more')!;
  const shortLow = simulateFullPath(story, ['s4-h-3yr', 's4-r-4', 's4-keep-nominal']);
  const longHigh = simulateFullPath(story, ['s4-h-10yr', 's4-r-8', 's4-keep-nominal']);

  assert.ok(longHigh.finalState.futureGoalCostPaise > shortLow.finalState.futureGoalCostPaise);
  assert.ok(longHigh.finalState.purchasingPowerPaise < shortLow.finalState.purchasingPowerPaise);
});
