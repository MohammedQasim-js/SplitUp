import { clampNonNegative } from './money';

export interface CashFlowInput {
  openingCashPaise: number;
  incomePaise: number;
  essentialExpensesPaise: number;
  discretionaryExpensesPaise: number;
  debtPaymentPaise?: number;
  feesPaise?: number;
  transferToSavingsPaise?: number;
  transferFromSavingsPaise?: number;
}

export interface CashFlowOutcome {
  /** Closing available cash; never negative. */
  closingCashPaise: number;
  /** Positive amount that could not be funded from available cash. */
  uncoveredShortfallPaise: number;
  /** Actual net change applied to available cash. */
  rawClosingBeforeClampPaise: number;
}

/**
 * Deterministic monthly cash-flow formula:
 * Closing available cash =
 *   Opening available cash
 *   + Income
 *   - Essential expenses
 *   - Discretionary expenses
 *   - Debt payments
 *   - Fees
 *   - Transfers to savings
 *   + Transfers from savings
 *
 * Negative available cash is prevented: any deficit below 0 is reported
 * explicitly as uncoveredShortfallPaise.
 */
export function calculateMonthlyCashFlow(input: CashFlowInput): CashFlowOutcome {
  const raw = Math.round(
    input.openingCashPaise +
      input.incomePaise -
      input.essentialExpensesPaise -
      input.discretionaryExpensesPaise -
      (input.debtPaymentPaise ?? 0) -
      (input.feesPaise ?? 0) -
      (input.transferToSavingsPaise ?? 0) +
      (input.transferFromSavingsPaise ?? 0)
  );

  if (raw < 0) {
    return {
      closingCashPaise: 0,
      uncoveredShortfallPaise: Math.abs(raw),
      rawClosingBeforeClampPaise: raw,
    };
  }

  return {
    closingCashPaise: raw,
    uncoveredShortfallPaise: 0,
    rawClosingBeforeClampPaise: raw,
  };
}

export interface BucketTransferOutcome {
  sourceAfterPaise: number;
  destinationAfterPaise: number;
  transferredPaise: number;
}

/**
 * Transfers funds strictly between buckets without double-counting or creating money.
 * Only transfers up to the available source balance.
 */
export function transferBetweenBuckets(
  sourcePaise: number,
  destinationPaise: number,
  requestedTransferPaise: number
): BucketTransferOutcome {
  const safeSource = clampNonNegative(sourcePaise);
  const safeDest = clampNonNegative(destinationPaise);
  const safeReq = clampNonNegative(requestedTransferPaise);
  const transferredPaise = Math.min(safeSource, safeReq);

  return {
    sourceAfterPaise: safeSource - transferredPaise,
    destinationAfterPaise: safeDest + transferredPaise,
    transferredPaise,
  };
}

export interface MonthlyDebtStepInput {
  previousBalancePaise: number;
  annualInterestRatePct: number;
  feePaise: number;
  intendedRepaymentPaise: number;
}

export interface MonthlyDebtStepOutcome {
  balanceAfterInterestPaise: number;
  interestChargedPaise: number;
  feeAppliedPaise: number;
  actualRepaymentPaise: number;
  closingDebtBalancePaise: number;
}

/**
 * Illustrative monthly compounding debt model:
 *   Balance after interest = Previous balance * (1 + Annual rate / 12)
 *   Balance after payment  = max(0, Balance after interest + illustrative fees - repayment)
 *
 * Not a lender quotation or real APR schedule.
 */
export function calculateMonthlyDebtStep(
  input: MonthlyDebtStepInput
): MonthlyDebtStepOutcome {
  const previous = clampNonNegative(input.previousBalancePaise);
  const monthlyRate = input.annualInterestRatePct / 100 / 12;
  const balanceAfterInterestPaise = Math.round(previous * (1 + monthlyRate));
  const interestChargedPaise = Math.max(0, balanceAfterInterestPaise - previous);
  const feeAppliedPaise = clampNonNegative(input.feePaise);
  const totalOwedBeforePayment = balanceAfterInterestPaise + feeAppliedPaise;
  const intended = clampNonNegative(input.intendedRepaymentPaise);
  const actualRepaymentPaise = Math.min(totalOwedBeforePayment, intended);
  const closingDebtBalancePaise = Math.max(0, totalOwedBeforePayment - actualRepaymentPaise);

  return {
    balanceAfterInterestPaise,
    interestChargedPaise,
    feeAppliedPaise,
    actualRepaymentPaise,
    closingDebtBalancePaise,
  };
}

/**
 * Illustrative future price under annual inflation:
 *   Future price = Current price * (1 + Annual inflation rate)^(Months / 12)
 */
export function calculateInflationFutureCost(
  currentPricePaise: number,
  annualInflationRatePct: number,
  months: number
): number {
  const safePrice = clampNonNegative(currentPricePaise);
  const safeMonths = Math.max(0, months);
  const years = safeMonths / 12;
  const rate = annualInflationRatePct / 100;
  if (rate <= -1) {
    throw new Error('Inflation rate cannot be less than or equal to -100%');
  }
  return Math.round(safePrice * Math.pow(1 + rate, years));
}

/**
 * Illustrative real purchasing power:
 *   Real purchasing power = Nominal amount / (1 + Annual inflation rate)^Years
 */
export function calculateRealPurchasingPower(
  nominalAmountPaise: number,
  annualInflationRatePct: number,
  years: number
): number {
  const safeNominal = clampNonNegative(nominalAmountPaise);
  const safeYears = Math.max(0, years);
  const rate = annualInflationRatePct / 100;
  if (rate <= -1) {
    throw new Error('Inflation rate cannot be less than or equal to -100%');
  }
  return Math.round(safeNominal / Math.pow(1 + rate, safeYears));
}

export function calculateGoalProgressPct(
  goalProgressPaise: number,
  goalTargetPaise: number
): number {
  if (goalTargetPaise <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((goalProgressPaise / goalTargetPaise) * 100)));
}
