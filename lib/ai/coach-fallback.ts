import { formatPaiseINR } from '@/lib/simulation/money';
import type { ScenarioDefinition, SimulationResult } from '@/types/scenario';
import type { CoachExplanation } from './coach-schema';

/**
 * Deterministic, beginner-friendly fallback grounded strictly in the
 * server-calculated SimulationResult. Never fabricates alternate balances
 * or claims to be AI-generated.
 */
export function buildFallbackCoachExplanation(
  scenario: ScenarioDefinition,
  result: SimulationResult,
  question?: string
): CoachExplanation {
  const f = result.finalState;
  const normalizedQ = (question ?? '').toLowerCase();

  const cash = formatPaiseINR(f.availableCashPaise);
  const savings = formatPaiseINR(f.savingsPaise);
  const emergency = formatPaiseINR(f.emergencyFundPaise);
  const debt = formatPaiseINR(f.outstandingDebtPaise);
  const interest = formatPaiseINR(f.interestAccumulatedPaise);
  const fees = formatPaiseINR(f.feesAccumulatedPaise);
  const shortfall = formatPaiseINR(f.uncoveredShortfallPaise);
  const purchasingPower = formatPaiseINR(f.purchasingPowerPaise);
  const futureGoalCost = formatPaiseINR(f.futureGoalCostPaise);
  const rate = scenario.assumptions.annualInterestRatePct;
  const inflation = f.effectiveInflationRatePct;

  let simpleExplanation: string;

  if (normalizedQ.includes('saving')) {
    simpleExplanation =
      f.uncoveredShortfallPaise > 0
        ? `In "${scenario.title}", savings and reserves can shrink when urgent bills or monthly spending exceed available cash. Your run ended with ${savings} in savings, ${emergency} in your emergency buffer, and an uncovered shortfall of ${shortfall} (cash itself never drops below ₹0).`
        : `In "${scenario.title}", your savings ended at ${savings} and your emergency fund at ${emergency}, with ${cash} in available cash. Whenever spending, transfers, or urgent expenses use liquidity faster than new income arrives, reserve buckets absorb the pressure first.`;
  } else if (normalizedQ.includes('interest')) {
    simpleExplanation =
      f.interestAccumulatedPaise > 0
        ? `Using this story's illustrative ${rate}% annual rate, ${interest} in interest built up on unpaid balances across the timeline, leaving ${debt} in outstanding debt and ${fees} in hypothetical fees. Interest grows month after month on whatever principal still remains.`
        : `No interest accumulated on this path (${interest}), and outstanding debt ended at ${debt}. Keeping balances at zero—or outside interest-bearing borrowing—prevented illustrative compounding charges in this fictional run.`;
  } else if (normalizedQ.includes('earlier') || normalizedQ.includes('paid earlier')) {
    simpleExplanation =
      f.interestAccumulatedPaise > 0 || f.outstandingDebtPaise > 0
        ? `In this run, illustrative interest reached ${interest} and fees reached ${fees} with ${debt} remaining. In general, paying a balance earlier reduces the amount future monthly compounding applies to, though it leaves less cash on hand for immediate needs—use the branch comparison panel below to see exact numbers for another path.`
        : `This fictional path already avoided interest charges (${interest}) and fees (${fees}), ending with ${debt} in debt. You can still test an alternative sequence in the branch comparison panel below to compare how timing affects cash (${cash}) and reserves (${emergency}).`;
  } else if (normalizedQ.includes('inflation') || normalizedQ.includes('goal')) {
    simpleExplanation =
      inflation > 0
        ? `With the scenario's illustrative ${inflation}% annual inflation rate, a future goal baseline of ${formatPaiseINR(f.goalTargetPaise)} adjusts to an estimated future cost of ${futureGoalCost}, while the real purchasing power of your ending balances is shown as ${purchasingPower}. Even when cash looks steady on paper, rising prices can gradually reduce what that money buys.`
        : `This story keeps inflation at ${inflation}%, so the displayed purchasing power (${purchasingPower}) reflects nominal balances in this simplified example rather than rising prices. Try "Tomorrow Costs More" to see how compounding inflation shifts a goal's future cost.`;
  } else {
    simpleExplanation = `Across your ${result.choicesMade.length} decision${result.choicesMade.length === 1 ? '' : 's'} in "${scenario.title}", the simulation ended with ${cash} in available cash, ${savings} in savings, ${emergency} in the emergency fund, and ${debt} in outstanding debt. ${
      f.interestAccumulatedPaise > 0
        ? `Illustrative interest reached ${interest} and fees reached ${fees}. `
        : ''
    }${
      f.uncoveredShortfallPaise > 0
        ? `An uncovered shortfall of ${shortfall} was recorded separately so cash never turned negative.`
        : `Available cash remained non-negative throughout this fictional timeline.`
    }`;
  }

  const keyLearningPoints: string[] = [
    `Liquid cash (${cash}), savings (${savings}), and emergency buffer (${emergency}) are tracked separately so transfers are never double-counted.`,
    f.outstandingDebtPaise > 0 || f.interestAccumulatedPaise > 0
      ? `Illustrative interest (${interest}) and fees (${fees}) add cost when balances stay unpaid or payments are skipped.`
      : `Ending debt is ${debt}, with ${interest} in illustrative interest and ${fees} in hypothetical fees.`,
    inflation > 0
      ? `At an illustrative ${inflation}% annual rate, future goal cost moves to ${futureGoalCost} while purchasing power reads ${purchasingPower}.`
      : scenario.debrief.keyTakeaways[0] ?? 'Small timing decisions compound across a multi-month timeline.',
  ];

  const tradeOffs: string[] = [
    'Keeping higher liquid cash improves short-term breathing room, but may slow debt reduction or goal progress.',
    'Building an emergency buffer softens unexpected expenses, though it temporarily sets money aside from discretionary spending.',
  ];

  return {
    simple_explanation: simpleExplanation,
    key_learning_points: keyLearningPoints,
    trade_offs: tradeOffs,
    reflection_question: scenario.debrief.reflectionPrompt,
  };
}
