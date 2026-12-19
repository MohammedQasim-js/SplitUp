export type ScenarioDifficulty = 'Beginner' | 'Intermediate' | 'Exploratory';

export type ScenarioPriority = 'core' | 'stretch';

export type SimulationStage =
  | 'INTRODUCTION'
  | 'INITIAL_STATE'
  | 'SITUATION'
  | 'CHOICES'
  | 'CONSEQUENCES'
  | 'COMPLETE';

export type LedgerCategory =
  | 'income'
  | 'essential_expense'
  | 'discretionary_expense'
  | 'savings_transfer'
  | 'emergency_transfer'
  | 'goal_transfer'
  | 'debt_payment'
  | 'interest_charge'
  | 'late_fee'
  | 'emergency_expense'
  | 'shortfall'
  | 'inflation_comparison';

export interface PersonaProfile {
  name: string;
  role: string;
  cityContext: string;
  summary: string;
  isFictional: true;
}

/**
 * Authoritative internal financial state represented strictly in integer paise
 * (1 INR = 100 paise) to prevent floating-point drift.
 */
export interface EngineFinancialState {
  availableCashPaise: number;
  savingsPaise: number;
  emergencyFundPaise: number;
  outstandingDebtPaise: number;
  totalIncomePaise: number;
  essentialExpensesPaise: number;
  discretionaryExpensesPaise: number;
  interestAccumulatedPaise: number;
  feesAccumulatedPaise: number;
  uncoveredShortfallPaise: number;
  goalProgressPaise: number;
  goalTargetPaise: number;
  purchasingPowerPaise: number;
  futureGoalCostPaise: number;
  effectiveInflationRatePct: number;
  effectiveHorizonMonths: number;
  missedPaymentCount: number;
  defaultTriggered: boolean;
}

export interface SimulationAssumptions {
  currency: 'INR';
  currencySymbol: '₹';
  label: string;
  horizonMonths: number;
  monthlyIncomeBase: number;
  monthlyEssentialExpenses: number;
  monthlyFlexibleExpenses: number;
  startingCashBalance: number;
  startingSavingsBuffer: number;
  startingGoalBalance: number;
  goalTargetAmount: number;
  startingDebtBalance: number;
  annualInterestRatePct: number;
  annualInflationRatePct: number;
  lateFeeAmount: number;
  defaultMissedPaymentThreshold: number;
  monthlyIncomeSchedule?: number[];
  incomeVarianceNote?: string;
  compoundingConvention: string;
  inflationConvention: string;
  caveats: string[];
}

export interface FinancialLedgerEntry {
  id: string;
  monthIndex: number;
  stepId: string;
  category: LedgerCategory;
  label: string;
  /** Signed delta in integer paise */
  amountPaise: number;
  /** Closing available cash after this entry in integer paise */
  availableCashAfterPaise: number;
  note?: string;
}

export interface TimelineSnapshot {
  monthIndex: number;
  label: string;
  availableCashPaise: number;
  savingsPaise: number;
  emergencyFundPaise: number;
  outstandingDebtPaise: number;
  goalProgressPaise: number;
  interestAccumulatedPaise: number;
  feesAccumulatedPaise: number;
  uncoveredShortfallPaise: number;
  purchasingPowerPaise: number;
  futureGoalCostPaise: number;
  netLiquidityPaise: number;
  eventsTriggered: string[];
}

/**
 * Choice financial effects expressed in integer rupees (converted deterministically
 * to integer paise by the simulation engine).
 */
export interface ChoiceEffect {
  /** Number of months this decision step advances (default 1) */
  monthsToAdvance?: number;
  /** Explicit recurring discretionary spend override for the step (in INR/month) */
  discretionaryMonthlyOverrideInr?: number;
  /** Delta applied to base monthly discretionary spend (in INR/month) */
  discretionaryMonthlyDeltaInr?: number;
  /** Transfer from available cash -> emergency fund (INR) */
  transferToEmergencyInr?: number;
  /** Transfer from available cash -> general/goal savings (INR) */
  transferToSavingsInr?: number;
  /** Drawdown from emergency fund -> available cash (INR) */
  drawFromEmergencyInr?: number;
  /** Drawdown from savings/goal -> available cash (INR) */
  drawFromSavingsInr?: number;
  /** One-time discretionary spending from available cash (INR) */
  oneTimeDiscretionarySpendInr?: number;
  /** Extra one-time fictional income bonus (INR) */
  oneTimeBonusIncomeInr?: number;
  /** Monthly debt repayment applied each month of this step (INR) */
  monthlyDebtPaymentInr?: number;
  /** Whether this choice intentionally skips debt repayment (triggers late fee rule) */
  missedDebtPayment?: boolean;
  /** Auto-cover any cash shortfall from emergency fund first, then savings */
  autoCoverShortfallFromReserves?: boolean;
  /** For inflation stories: override the comparison horizon in months */
  comparisonHorizonMonths?: number;
  /** For inflation stories: override the illustrative annual inflation rate (%) */
  comparisonInflationRatePct?: number;
  /** Add an optional goal top-up transfer from cash/savings */
  goalTargetAdjustToInflation?: boolean;
  /** Concise deterministic consequence note shown immediately after choosing */
  consequenceSummary: string;
}

export interface ScenarioChoice {
  id: string;
  title: string;
  summary: string;
  immediateTradeOff: string;
  tags: string[];
  effect: ChoiceEffect;
}

export interface ScenarioEvent {
  id: string;
  monthIndex: number;
  title: string;
  description: string;
  type: 'urgent_expense' | 'income_dip' | 'income_surge' | 'fee_trigger' | 'inflation_shift';
  /** Positive expense amount (INR) for urgent_expense, or signed delta for notes */
  amountInr: number;
  /** How the engine should apply this event deterministically */
  action: 'deduct_cash_with_shortfall' | 'note_only' | 'update_inflation_rate';
}

export interface ScenarioStep {
  id: string;
  chapterId: string;
  order: number;
  monthIndex: number;
  title: string;
  narrative: string;
  prompt: string;
  choices: ScenarioChoice[];
  scheduledEvents: ScenarioEvent[];
  conceptCallout: {
    term: string;
    explanation: string;
  };
}

export interface ScenarioChapter {
  id: string;
  order: number;
  title: string;
  summary: string;
  learningFocus: string;
}

export interface LearningDebrief {
  headline: string;
  plainLanguageSummary: string;
  keyTakeaways: string[];
  habitsToPractice: string[];
  reflectionPrompt: string;
  nextStorySlug?: string;
  caveat: string;
}

export interface ScenarioDefinition {
  id: string;
  slug: string;
  version: string;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  priority: ScenarioPriority;
  difficulty: ScenarioDifficulty;
  durationMinutes: number;
  mode: 'cashflow' | 'debt' | 'seasonal' | 'inflation';
  concepts: string[];
  learningOutcomes: string[];
  heroImage: string;
  heroImageAlt: string;
  isPublished: boolean;
  persona: PersonaProfile;
  assumptions: SimulationAssumptions;
  chapters: ScenarioChapter[];
  steps: ScenarioStep[];
  debrief: LearningDebrief;
}

export interface ChoiceRecord {
  stepId: string;
  stepTitle: string;
  choiceId: string;
  choiceTitle: string;
  idempotencyKey: string;
  monthStart: number;
  monthEnd: number;
  consequenceSummary: string;
  eventsTriggered: string[];
  stateAfter: EngineFinancialState;
}

export interface SimulationSession {
  runId: string;
  scenarioId: string;
  scenarioSlug: string;
  scenarioVersion: string;
  stage: SimulationStage;
  currentStepIndex: number;
  currentMonth: number;
  currentDiscretionaryMonthlyPaise: number;
  state: EngineFinancialState;
  ledger: FinancialLedgerEntry[];
  timeline: TimelineSnapshot[];
  choicesMade: ChoiceRecord[];
  eventsEncountered: ScenarioEvent[];
  seenIdempotencyKeys: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SimulationResult {
  scenarioId: string;
  scenarioSlug: string;
  scenarioVersion: string;
  finalState: EngineFinancialState;
  timeline: TimelineSnapshot[];
  ledger: FinancialLedgerEntry[];
  choicesMade: ChoiceRecord[];
  selectedChoiceIds: string[];
  eventsEncountered: ScenarioEvent[];
  debrief: LearningDebrief;
  calculatedDeterministically: true;
  calculatedAt: string;
}

export interface BranchComparisonMetric {
  key: string;
  label: string;
  baselinePaise: number;
  alternativePaise: number;
  deltaPaise: number;
  isCount?: boolean;
  tradeOffNote: string;
}

export interface BranchComparisonResult {
  scenarioSlug: string;
  scenarioVersion: string;
  baselineChoices: Array<{ stepId: string; choiceTitle: string }>;
  alternativeChoices: Array<{ stepId: string; choiceTitle: string }>;
  metrics: BranchComparisonMetric[];
  neutralSummary: string;
  disclaimer: string;
}

export interface CompletedRunSummary {
  runId: string;
  slug: string;
  title: string;
  completedAt: string;
  availableCashPaise: number;
  savingsPaise: number;
  emergencyFundPaise: number;
  outstandingDebtPaise: number;
  selectedChoiceIds: string[];
}
