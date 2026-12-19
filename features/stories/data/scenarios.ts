import type { ScenarioDefinition } from '@/types/scenario';

export const SCENARIO_DEFINITIONS: ScenarioDefinition[] = [
  {
    id: 'scn-01-4000-choice',
    slug: 'the-4000-choice',
    version: '2.0.0',
    order: 1,
    title: 'The ₹4,000 Choice',
    subtitle: 'Surplus income, emergency buffers, and everyday trade-offs',
    description:
      'A fictional young professional finishes each month with ₹4,000 left after essentials. Decide how to divide it before an unexpected expense tests liquidity and a future goal adjusts for rising prices.',
    priority: 'core',
    difficulty: 'Beginner',
    durationMinutes: 4,
    mode: 'cashflow',
    concepts: ['Budgeting', 'Prioritisation', 'Liquidity', 'Emergency savings'],
    learningOutcomes: [
      'Balance an emergency buffer, a planned goal, and discretionary spending.',
      'See how an unplanned expense affects liquidity depending on earlier choices.',
      'Compare nominal goal savings against an inflation-adjusted future cost.',
    ],
    heroImage: '/images/story-4000-choice.jpg',
    heroImageAlt:
      'Frosted glass reserve jar with matte ceramic bowls and folded linen notebook on pale sage stone',
    isPublished: true,
    persona: {
      name: 'Riya Nair (fictional)',
      role: 'Junior Operations Coordinator',
      cityContext: 'Tier-2 city, rented shared flat',
      summary:
        'Earns ₹24,000/month in this fictional story. Fixed essentials (rent, groceries, commute, utilities) total ₹20,000/month, leaving ₹4,000 available each month.',
      isFictional: true,
    },
    assumptions: {
      currency: 'INR',
      currencySymbol: '₹',
      label: 'Illustrative 6-month surplus & unexpected expense scenario',
      horizonMonths: 6,
      monthlyIncomeBase: 24000,
      monthlyEssentialExpenses: 20000,
      monthlyFlexibleExpenses: 0,
      startingCashBalance: 6500,
      startingSavingsBuffer: 2500,
      startingGoalBalance: 1500,
      goalTargetAmount: 15000,
      startingDebtBalance: 0,
      annualInterestRatePct: 0,
      annualInflationRatePct: 6,
      lateFeeAmount: 0,
      defaultMissedPaymentThreshold: 0,
      compoundingConvention:
        'Simple cash-flow tracking in integer paise; zero deposit interest assumed so category transfers stay transparent.',
      inflationConvention:
        'Illustrative 6% annual inflation used in Month 6 to compare the nominal ₹15,000 course goal with a higher future price.',
      caveats: [
        'All incomes, expenses, repairs, and inflation rates are fictional educational examples.',
        'Transfers into savings or an emergency fund move existing cash — they never create money.',
      ],
    },
    chapters: [
      {
        id: 'ch-01-surplus',
        order: 1,
        title: 'Chapter 1: Dividing the ₹4,000 Surplus',
        summary: 'Allocate two steady months of ₹4,000 post-essential surplus across competing priorities.',
        learningFocus: 'Budgeting & prioritisation',
      },
      {
        id: 'ch-02-shock',
        order: 2,
        title: 'Chapter 2: The Unexpected Repair',
        summary: 'A fictional ₹5,200 laptop repair arrives in Month 3 and tests liquidity.',
        learningFocus: 'Emergency buffer resilience',
      },
      {
        id: 'ch-03-inflation-goal',
        order: 3,
        title: 'Chapter 3: Goal Check & Rising Prices',
        summary: 'Check how much cash flexibility remains after 6 months and compare against an inflation-adjusted course fee.',
        learningFocus: 'Purchasing power awareness',
      },
    ],
    steps: [
      {
        id: 's1-allocate-surplus',
        chapterId: 'ch-01-surplus',
        order: 1,
        monthIndex: 2,
        title: 'Two Steady Months Leave ₹4,000/mo Unassigned',
        narrative:
          'Riya earns ₹24,000/month and covers ₹20,000 in essential bills, leaving ₹4,000/month before flexible spending or saving. Starting cash is ₹6,500, emergency reserve is ₹2,500, and course-goal savings stand at ₹1,500.',
        prompt: 'Over Months 1 and 2, how should Riya split the ₹4,000 monthly surplus?',
        choices: [
          {
            id: 's1-emergency-first',
            title: 'Build Emergency Buffer First',
            summary: 'Transfer ₹5,000 to emergency fund, ₹2,000 to the course goal, and keep ₹500/mo flexible.',
            immediateTradeOff: 'Strongest cushion against surprise bills; slower early goal progress.',
            tags: ['Emergency fund', 'Liquidity'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 500,
              transferToEmergencyInr: 5000,
              transferToSavingsInr: 2000,
              consequenceSummary:
                'Prioritizing the buffer raised the emergency fund by ₹5,000 and kept Month 1–2 discretionary spend modest at ₹500/mo.',
            },
          },
          {
            id: 's1-balanced-split',
            title: 'Balance Buffer, Goal & Wants',
            summary: 'Transfer ₹3,000 to emergency fund, ₹3,000 to the goal, and spend ₹1,000/mo flexibly.',
            immediateTradeOff: 'Even progress across priorities with moderate shock protection.',
            tags: ['Balanced', 'Trade-off'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 1000,
              transferToEmergencyInr: 3000,
              transferToSavingsInr: 3000,
              consequenceSummary:
                'Both reserve and course savings grew by ₹3,000 each while leaving modest room for flexible spending.',
            },
          },
          {
            id: 's1-goal-focused',
            title: 'Push Hard Toward Planned Goal',
            summary: 'Transfer ₹5,000 to the course goal, ₹1,000 to emergency fund, and spend ₹1,000/mo flexibly.',
            immediateTradeOff: 'Faster goal milestone, thinner emergency cushion if a surprise arrives.',
            tags: ['Goal priority', 'Lower buffer'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 1000,
              transferToEmergencyInr: 1000,
              transferToSavingsInr: 5000,
              consequenceSummary:
                'Goal savings jumped by ₹5,000, while the emergency reserve grew by only ₹1,000.',
            },
          },
          {
            id: 's1-discretionary-first',
            title: 'Enjoy Weekend Plans & Keep Cash Loose',
            summary: 'Spend ₹3,000/mo flexibly, transfer ₹2,000 to the goal, and add ₹0 to emergency fund.',
            immediateTradeOff: 'Most comfort in Months 1–2, minimal added protection before a shock.',
            tags: ['Discretionary', 'Higher liquidity risk'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 3000,
              transferToEmergencyInr: 0,
              transferToSavingsInr: 2000,
              consequenceSummary:
                'Higher discretionary comfort reduced the free surplus retained inside cash and emergency reserves.',
            },
          },
        ],
        scheduledEvents: [],
        conceptCallout: {
          term: 'Pay yourself intentionally',
          explanation:
            'Moving funds to an emergency reserve or planned goal transfers existing rupees between categories—it shapes what is available later without creating extra income.',
        },
      },
      {
        id: 's1-unexpected-repair',
        chapterId: 'ch-02-shock',
        order: 2,
        monthIndex: 4,
        title: 'Month 3: Unexpected ₹5,200 Laptop Repair',
        narrative:
          'Riya’s work laptop needs an urgent ₹5,200 battery and keyboard replacement in Month 3. Decide which bucket should absorb the shock across Months 3 and 4.',
        prompt: 'How should Riya cover the ₹5,200 urgent repair?',
        choices: [
          {
            id: 's1-repair-from-emergency',
            title: 'Draw From Emergency Fund',
            summary: 'Pull ₹5,200 from emergency reserves first and trim discretionary spend to ₹500/mo.',
            immediateTradeOff: 'Protects course goal progress while depleting the reserve cushion.',
            tags: ['Buffer use', 'Goal protected'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 500,
              drawFromEmergencyInr: 5200,
              autoCoverShortfallFromReserves: true,
              consequenceSummary:
                'Using the emergency reserve absorbed up to ₹5,200 directly; any remaining gap drew automatically from available cash or savings.',
            },
          },
          {
            id: 's1-repair-from-goal',
            title: 'Dip Into Course Goal Savings',
            summary: 'Pull ₹5,200 from goal savings to leave the emergency fund untouched.',
            immediateTradeOff: 'Keeps reserve intact, but pushes back the course-goal timeline.',
            tags: ['Goal setback', 'Reserve intact'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 500,
              drawFromSavingsInr: 5200,
              autoCoverShortfallFromReserves: true,
              consequenceSummary:
                'Goal savings carried the repair expense so the emergency reserve stayed available for another shock.',
            },
          },
          {
            id: 's1-repair-from-cash',
            title: 'Pause Wants & Pay From Cash Flow',
            summary: 'Drop discretionary spending to ₹0/mo and pay the repair straight from available cash.',
            immediateTradeOff: 'Preserves both reserve and goal if cash suffices; tightest daily cash margin.',
            tags: ['Zero wants', 'Tight cash'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 0,
              autoCoverShortfallFromReserves: false,
              consequenceSummary:
                'Discretionary spending paused completely so cash flow covered the repair directly (any deficit shows as uncovered shortfall).',
            },
          },
        ],
        scheduledEvents: [
          {
            id: 'evt-s1-repair',
            monthIndex: 3,
            title: 'Unexpected Laptop Repair',
            description: 'Fictional ₹5,200 battery and keyboard replacement required for work.',
            type: 'urgent_expense',
            amountInr: 5200,
            action: 'deduct_cash_with_shortfall',
          },
        ],
        conceptCallout: {
          term: 'Liquidity vs. earmarking',
          explanation:
            'Emergency savings exist precisely so a sudden expense does not force borrowing or interrupt long-term goals.',
        },
      },
      {
        id: 's1-inflation-check',
        chapterId: 'ch-03-inflation-goal',
        order: 3,
        monthIndex: 6,
        title: 'Month 6: Checking the Goal Against Rising Prices',
        narrative:
          'At an illustrative 6% annual inflation rate, a ₹15,000 course fee today is projected to cost more as months pass (₹15,443 in 6 months; ₹15,900 in 12 months). Decide how to finish Months 5 and 6.',
        prompt: 'How should Riya finish the final two months?',
        choices: [
          {
            id: 's1-finish-rebuild-buffer',
            title: 'Rebuild Emergency Reserve',
            summary: 'Keep wants at ₹500/mo and transfer ₹4,000 back into emergency savings.',
            immediateTradeOff: 'Stronger safety net ahead of the next surprise; slower course top-up.',
            tags: ['Resilience', 'Buffer'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 500,
              transferToEmergencyInr: 4000,
              consequenceSummary:
                'Rebuilt the emergency cushion while checking how inflation nudged the future course price higher.',
            },
          },
          {
            id: 's1-finish-topup-goal',
            title: 'Top Up Goal for Inflation Gap',
            summary: 'Keep wants at ₹500/mo, transfer ₹4,000 to the course goal, and adjust the target upward.',
            immediateTradeOff: 'Moves closer to the real inflation-adjusted course fee; leaves less new cash.',
            tags: ['Inflation aware', 'Goal'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 500,
              transferToSavingsInr: 4000,
              goalTargetAdjustToInflation: true,
              consequenceSummary:
                'Directed ₹4,000 toward the course goal while comparing nominal savings against the 6%/yr illustrative inflation path.',
            },
          },
          {
            id: 's1-finish-flexible',
            title: 'Resume Comfortable Spending',
            summary: 'Spend ₹2,500/mo flexibly and leave remaining surplus in available cash.',
            immediateTradeOff: 'Higher immediate comfort, slower recovery of reserves and goal progress.',
            tags: ['Cash loose', 'Lifestyle'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 2500,
              consequenceSummary:
                'Kept life comfortable in Months 5–6 with fewer dedicated transfers into savings or emergency buckets.',
            },
          },
        ],
        scheduledEvents: [
          {
            id: 'evt-s1-inflation-note',
            monthIndex: 6,
            title: 'Illustrative Inflation Price Check',
            description: 'Under a hypothetical 6%/yr rate, a ₹15,000 goal grows gently in nominal rupee cost.',
            type: 'inflation_shift',
            amountInr: 6,
            action: 'update_inflation_rate',
          },
        ],
        conceptCallout: {
          term: 'Rising goal cost',
          explanation:
            'Even when you save steadily, inflation quietly increases what a future purchase costs in nominal rupees.',
        },
      },
    ],
    debrief: {
      headline: 'Every rupee assigned to one bucket reshapes flexibility elsewhere',
      plainLanguageSummary:
        'Over six fictional months, Riya’s opening ₹4,000 monthly surplus showed how early priorities dictate calm or strain when a ₹5,200 surprise arrives — and why checking future goal prices matters.',
      keyTakeaways: [
        'Transfers between cash, emergency reserves, and goal savings protect priorities without creating new money.',
        'Emergency reserves absorb sudden bills so planned goals stay on track.',
        'Illustrative inflation reminds learners to compare nominal balances with real future prices.',
      ],
      habitsToPractice: [
        'Decide how monthly surplus is split right after essentials are covered.',
        'Separate urgent-expense reserves from planned purchase goals.',
      ],
      reflectionPrompt:
        'If you replay with a different Month 1 split, how does the Month 3 repair feel different?',
      nextStorySlug: 'the-cost-of-waiting',
      caveat: 'Educational simulation with fictional values only; not personalized financial advice.',
    },
  },
  {
    id: 'scn-02-cost-of-waiting',
    slug: 'the-cost-of-waiting',
    version: '2.0.0',
    order: 2,
    title: 'The Cost of Waiting',
    subtitle: 'Illustrative interest, repayment timing, late fees, and default rules',
    description:
      'A fictional learner carries a ₹12,000 educational obligation. Compare making an early repayment, following a smaller schedule, or delaying — using explicitly labelled example rates.',
    priority: 'core',
    difficulty: 'Intermediate',
    durationMinutes: 5,
    mode: 'debt',
    concepts: ['Interest', 'Repayment discipline', 'Timing', 'Default consequences'],
    learningOutcomes: [
      'Trace illustrative monthly compounding on an unpaid fictional balance.',
      'See how missed-payment fees stack directly onto accumulating debt.',
      'Weigh short-term cash comfort against long-term total repayment cost.',
    ],
    heroImage: '/images/story-cost-of-waiting.jpg',
    heroImageAlt:
      'Slender dark-teal hourglass beside ascending celadon stone blocks in calm diffused light',
    isPublished: true,
    persona: {
      name: 'Kabir Verma (fictional)',
      role: 'Junior Field Technician',
      cityContext: 'Suburban commuter household',
      summary:
        'Took a fictional ₹12,000 educational/repair obligation. Earns ₹22,500/month with ₹17,500 in essential bills, ₹2,000 base flexible spend, ₹9,000 starting cash, and ₹3,000 in emergency reserve.',
      isFictional: true,
    },
    assumptions: {
      currency: 'INR',
      currencySymbol: '₹',
      label: 'Illustrative revolving obligation (example rate & fee rules only)',
      horizonMonths: 6,
      monthlyIncomeBase: 22500,
      monthlyEssentialExpenses: 17500,
      monthlyFlexibleExpenses: 2000,
      startingCashBalance: 9000,
      startingSavingsBuffer: 3000,
      startingGoalBalance: 0,
      goalTargetAmount: 0,
      startingDebtBalance: 12000,
      annualInterestRatePct: 24,
      annualInflationRatePct: 0,
      lateFeeAmount: 500,
      defaultMissedPaymentThreshold: 2,
      compoundingConvention:
        'Simplified monthly compounding: Balance × (1 + 0.24 / 12) = 2% per month on the previous balance. Clearly illustrative — not a real lender APR quote.',
      inflationConvention: 'Inflation set to 0% in this story so debt interest and fees stay isolated.',
      caveats: [
        '24%/yr rate and ₹500 late fee are fictional teaching examples, not any real bank or card terms.',
        'Default flag triggers strictly after 2 scripted missed payments inside this story; does not represent real credit-bureau rules.',
      ],
    },
    chapters: [
      {
        id: 'ch-02-terms',
        order: 1,
        title: 'Chapter 1: First Repayment Choice',
        summary: 'Inspect the 24%/yr illustrative rate and ₹500 late fee rule before deciding how to pay Months 1–2.',
        learningFocus: 'Timing & early payoff',
      },
      {
        id: 'ch-02-follow-up',
        order: 2,
        title: 'Chapter 2: The Second Billing Cycle',
        summary: 'Adjust your repayment pace in Months 3–4 — or observe how a second missed payment triggers the default rule.',
        learningFocus: 'Compounding & default',
      },
      {
        id: 'ch-02-bonus',
        order: 3,
        title: 'Chapter 3: A ₹2,500 Extra Bonus',
        summary: 'Decide whether a one-time fictional bonus clears remaining debt, builds a buffer, or funds wants.',
        learningFocus: 'Repayment vs. liquidity',
      },
    ],
    steps: [
      {
        id: 's2-initial-repay',
        chapterId: 'ch-02-terms',
        order: 1,
        monthIndex: 2,
        title: 'First Statement Due (₹12,000 Balance)',
        narrative:
          'Assumptions visible up front: 24% illustrative annual rate (2%/month), ₹500 hypothetical fee per missed payment, and default warning after 2 missed payments. Kabir has ₹9,000 cash and ₹3,000 emergency reserve.',
        prompt: 'What repayment plan should Kabir use for Months 1 and 2?',
        choices: [
          {
            id: 's2-early-strong',
            title: 'Affordable Early Payment (₹4,500/mo)',
            summary: 'Use starting cash cushion plus monthly surplus to reduce principal rapidly.',
            immediateTradeOff: 'Lowest interest accumulated, noticeably lower available cash.',
            tags: ['Low interest', 'Fast payoff'],
            effect: {
              monthsToAdvance: 2,
              monthlyDebtPaymentInr: 4500,
              consequenceSummary:
                'Early ₹4,500/mo payments shrank the principal quickly, cutting future monthly interest charges.',
            },
          },
          {
            id: 's2-smaller-schedule',
            title: 'Smaller Steady Schedule (₹2,200/mo)',
            summary: 'Keep monthly cash comfortable while steadily paying down more than the minimum.',
            immediateTradeOff: 'Balanced cash retention with moderate ongoing interest.',
            tags: ['Steady', 'Moderate cost'],
            effect: {
              monthsToAdvance: 2,
              monthlyDebtPaymentInr: 2200,
              consequenceSummary:
                'Steady ₹2,200/mo payments protected available cash while allowing moderate interest to accrue.',
            },
          },
          {
            id: 's2-minimum-only',
            title: 'Minimum Payment Only (₹1,200/mo)',
            summary: 'Pay only ₹1,200/mo to keep cash balance highest in the short term.',
            immediateTradeOff: 'High short-term cash, slow balance drop as 2%/mo interest accumulates.',
            tags: ['Compounding', 'Higher cost'],
            effect: {
              monthsToAdvance: 2,
              monthlyDebtPaymentInr: 1200,
              consequenceSummary:
                'Minimum payments preserved liquidity now while leaving most of the ₹12,000 balance exposed to compounding.',
            },
          },
          {
            id: 's2-delay-first',
            title: 'Delay Repayment (Miss Month 1)',
            summary: 'Skip repayment in Month 1 and pay ₹0 to keep all cash immediately on hand.',
            immediateTradeOff: 'Adds the hypothetical ₹500 late fee and full compounding on the larger balance.',
            tags: ['Late fee', 'Missed payment'],
            effect: {
              monthsToAdvance: 2,
              missedDebtPayment: true,
              monthlyDebtPaymentInr: 0,
              consequenceSummary:
                'Delaying Month 1 triggered the scripted ₹500 late fee and let monthly interest compound across the full balance.',
            },
          },
        ],
        scheduledEvents: [
          {
            id: 'evt-s2-rule',
            monthIndex: 1,
            title: 'Illustrative Monthly Compounding Applied',
            description: 'Example 2%/month interest applies before repayment according to the scenario formula.',
            type: 'fee_trigger',
            amountInr: 0,
            action: 'note_only',
          },
        ],
        conceptCallout: {
          term: 'Balance after interest',
          explanation:
            'Every month unpaid principal earns illustrative interest: Balance × (1 + 24% / 12). Paying earlier shrinks the base future interest grows on.',
        },
      },
      {
        id: 's2-mid-cycle',
        chapterId: 'ch-02-follow-up',
        order: 2,
        monthIndex: 4,
        title: 'Months 3–4: Mid-Point Repayment Decision',
        narrative:
          'Halfway through the timeline, inspect how much illustrative interest has already been added to Kabir’s fictional balance.',
        prompt: 'How should Kabir handle Months 3 and 4?',
        choices: [
          {
            id: 's2-mid-accelerate',
            title: 'Accelerate Repayment (₹4,500/mo)',
            summary: 'Direct maximum affordable cash to shrink or clear the remaining obligation.',
            immediateTradeOff: 'Sharply reduces remaining interest, keeps cash margin tighter.',
            tags: ['Catch-up', 'Lower cost'],
            effect: {
              monthsToAdvance: 2,
              monthlyDebtPaymentInr: 4500,
              consequenceSummary:
                'Increased payments reduced the remaining debt base and stopped further compounding where cleared.',
            },
          },
          {
            id: 's2-mid-moderate',
            title: 'Continue Moderate Pace (₹2,000/mo)',
            summary: 'Keep ₹2,000/mo payments while protecting everyday liquidity.',
            immediateTradeOff: 'Steadier cash buffer alongside additional monthly interest.',
            tags: ['Balanced', 'Cash comfort'],
            effect: {
              monthsToAdvance: 2,
              monthlyDebtPaymentInr: 2000,
              consequenceSummary:
                'A moderate pace balanced day-to-day cash availability against gradual debt reduction.',
            },
          },
          {
            id: 's2-mid-miss',
            title: 'Delay Again (Miss Month 3)',
            summary: 'Skip another billing cycle to see how repeated missed payments behave.',
            immediateTradeOff: 'Adds another ₹500 hypothetical fee and may trigger the illustrative default rule.',
            tags: ['Default rule', 'Fee risk'],
            effect: {
              monthsToAdvance: 2,
              missedDebtPayment: true,
              monthlyDebtPaymentInr: 0,
              consequenceSummary:
                'A missed payment added another ₹500 late fee and pushed the debt balance higher through compounding.',
            },
          },
        ],
        scheduledEvents: [],
        conceptCallout: {
          term: 'Default consequences (illustrative)',
          explanation:
            'When missed payments repeat (2 in this fictional story), balances snowball from both fees and interest — real lenders publish their own distinct terms.',
        },
      },
      {
        id: 's2-bonus-choice',
        chapterId: 'ch-02-bonus',
        order: 3,
        monthIndex: 6,
        title: 'Months 5–6: A ₹2,500 Fictional Bonus Arrives',
        narrative:
          'Kabir earns a one-time ₹2,500 side-project bonus in Month 5. Decide how to pair it with the final two months of repayment.',
        prompt: 'Where should the bonus and final two months go?',
        choices: [
          {
            id: 's2-bonus-debt',
            title: 'Put Bonus Toward Remaining Debt',
            summary: 'Add ₹2,500 bonus to cash and commit ₹3,500/mo toward clearing the obligation.',
            immediateTradeOff: 'Minimizes final debt and interest; leaves fewer savings added.',
            tags: ['Debt reduction', 'Interest savings'],
            effect: {
              monthsToAdvance: 2,
              oneTimeBonusIncomeInr: 2500,
              monthlyDebtPaymentInr: 3500,
              consequenceSummary:
                'Directing the fictional bonus toward repayment lowered remaining debt and final interest exposure.',
            },
          },
          {
            id: 's2-bonus-reserve',
            title: 'Move ₹2,500 Bonus to Emergency Fund',
            summary: 'Keep ₹2,500 safely in reserve and pay ₹1,500/mo toward debt.',
            immediateTradeOff: 'Builds a stronger emergency cushion while carrying slightly more balance.',
            tags: ['Buffer', 'Liquidity'],
            effect: {
              monthsToAdvance: 2,
              oneTimeBonusIncomeInr: 2500,
              transferToEmergencyInr: 2500,
              monthlyDebtPaymentInr: 1500,
              consequenceSummary:
                'Strengthened Kabir’s safety net while continuing modest monthly repayments.',
            },
          },
          {
            id: 's2-bonus-spend',
            title: 'Spend Bonus & Keep Minimum Pace',
            summary: 'Spend the ₹2,500 bonus on flexible wants and pay ₹1,000/mo toward debt.',
            immediateTradeOff: 'Immediate enjoyment; highest ending debt and cumulative interest.',
            tags: ['Wants', 'Higher remaining debt'],
            effect: {
              monthsToAdvance: 2,
              oneTimeBonusIncomeInr: 2500,
              oneTimeDiscretionarySpendInr: 2500,
              monthlyDebtPaymentInr: 1000,
              consequenceSummary:
                'Spending the bonus kept discretionary comfort high while leaving a larger balance rolling forward.',
            },
          },
        ],
        scheduledEvents: [],
        conceptCallout: {
          term: 'Opportunity cost of windfalls',
          explanation:
            'One-time bonuses can either stop compounding interest early or strengthen emergency cash—compare both outcomes side by side.',
        },
      },
    ],
    debrief: {
      headline: 'Timing changes the total cost of the exact same ₹12,000 obligation',
      plainLanguageSummary:
        'Delaying payments keeps cash available briefly, but illustrative monthly compounding and hypothetical ₹500 late fees quickly increase what must be repaid later.',
      keyTakeaways: [
        'Early repayment lowers both the outstanding balance and future compounding charges.',
        'Repeated missed payments trigger illustrative fees and default warnings in this model.',
        'Balancing debt reduction with a modest reserve helps avoid future emergency borrowing.',
      ],
      habitsToPractice: [
        'Always inspect both the compounding interval and any late-fee rule in example statements.',
        'Avoid assuming every real lender uses identical fees or default timelines.',
      ],
      reflectionPrompt:
        'Compare an early-payoff path against a delayed path — how much extra illustrative interest and fees appeared?',
      nextStorySlug: 'uneven-monsoon-months',
      caveat: 'Illustrative math model only; does not represent actual lenders, APRs, or credit scores.',
    },
  },
  {
    id: 'scn-03-monsoon-months',
    slug: 'uneven-monsoon-months',
    version: '2.0.0',
    order: 3,
    title: 'Uneven Monsoon Months',
    subtitle: 'Variable income, seasonal dips, shortfalls, and recovery',
    description:
      'A fictional household experiences strong dry-season income followed by heavy monsoon slowdowns. Navigate a 6-month variable income timeline and test emergency buffer resilience.',
    priority: 'core',
    difficulty: 'Intermediate',
    durationMinutes: 5,
    mode: 'seasonal',
    concepts: ['Variable income', 'Liquidity', 'Financial resilience', 'Shortfalls'],
    learningOutcomes: [
      'Plan recurring discretionary spending around lean months rather than peak months.',
      'See how peak-month reserves bridge seasonal dips without uncovered shortfalls.',
      'Track recovery across Months 5 and 6 after heavy monsoon weeks.',
    ],
    heroImage: '/images/story-monsoon-months.jpg',
    heroImageAlt:
      'Smooth dark river stepping stones inside a pale ceramic basin with gentle rain ripples',
    isPublished: true,
    persona: {
      name: 'Meera & Arun Kulkarni (fictional)',
      role: 'Independent Appliance Repair & Seasonal Delivery',
      cityContext: 'Coastal town with heavy monsoon slowdown',
      summary:
        'Essential household bills stay steady at ₹18,500/month while fictional income swings from ₹32,000 in peak dry months down to ₹11,500 during heavy rain.',
      isFictional: true,
    },
    assumptions: {
      currency: 'INR',
      currencySymbol: '₹',
      label: 'Illustrative 6-month seasonal income profile',
      horizonMonths: 6,
      monthlyIncomeBase: 24000,
      monthlyIncomeSchedule: [32000, 30000, 11500, 12000, 25000, 29000],
      monthlyEssentialExpenses: 18500,
      monthlyFlexibleExpenses: 3000,
      startingCashBalance: 3000,
      startingSavingsBuffer: 5000,
      startingGoalBalance: 0,
      goalTargetAmount: 0,
      startingDebtBalance: 0,
      annualInterestRatePct: 0,
      annualInflationRatePct: 0,
      lateFeeAmount: 0,
      defaultMissedPaymentThreshold: 0,
      incomeVarianceNote:
        'Monthly earnings schedule: M1 ₹32,000 · M2 ₹30,000 · M3 ₹11,500 · M4 ₹12,000 · M5 ₹25,000 · M6 ₹29,000.',
      compoundingConvention: 'Deterministic monthly cash-flow tracking across 6 fictional calendar months.',
      inflationConvention: 'Inflation set to 0% so seasonal income swings remain clear.',
      caveats: [
        'Income fluctuations are scripted educational examples, not real gig-economy forecasts.',
        'Negative cash is prevented; any unpaid gap is displayed explicitly as uncovered shortfall.',
      ],
    },
    chapters: [
      {
        id: 'ch-03-peak',
        order: 1,
        title: 'Chapter 1: Strong Dry-Season Earnings',
        summary: 'Month 1 brings ₹32,000 before monsoon rains begin.',
        learningFocus: 'Peak-month saving',
      },
      {
        id: 'ch-03-urgent',
        order: 2,
        title: 'Chapter 2: Scooter Maintenance Before the Rain',
        summary: 'Month 2 earns ₹30,000, alongside an urgent ₹2,800 brake repair.',
        learningFocus: 'Handling urgent expenses',
      },
      {
        id: 'ch-03-trough',
        order: 3,
        title: 'Chapter 3: The Lean Monsoon Trough',
        summary: 'Income drops to ₹11,500 (Month 3) and ₹12,000 (Month 4), below ₹18,500 essential bills.',
        learningFocus: 'Drawdown vs. shortfall',
      },
      {
        id: 'ch-03-recovery',
        order: 4,
        title: 'Chapter 4: Post-Monsoon Recovery',
        summary: 'Earnings climb back to ₹25,000 and ₹29,000 — choose how to rebuild.',
        learningFocus: 'Cycle resilience',
      },
    ],
    steps: [
      {
        id: 's3-peak-month',
        chapterId: 'ch-03-peak',
        order: 1,
        monthIndex: 1,
        title: 'Month 1: Strong Earnings Arrive (₹32,000)',
        narrative:
          'Dry-season bookings brought ₹32,000 this month against ₹18,500 in fixed essentials. Historical patterns in this fictional story point to two slower monsoon months ahead.',
        prompt: 'How should the household allocate Month 1’s strong earnings?',
        choices: [
          {
            id: 's3-bank-peak',
            title: 'Save ₹8,000 to Monsoon Buffer',
            summary: 'Keep flexible spending modest at ₹2,500/mo and set aside ₹8,000 for lean weeks.',
            immediateTradeOff: 'Strongest protection for Months 3–4; disciplined lifestyle during peak season.',
            tags: ['Smoothing', 'Buffer first'],
            effect: {
              monthsToAdvance: 1,
              discretionaryMonthlyOverrideInr: 2500,
              transferToEmergencyInr: 8000,
              consequenceSummary:
                'Added ₹8,000 directly into the monsoon emergency fund while keeping recurring wants modest.',
            },
          },
          {
            id: 's3-split-peak',
            title: 'Save ₹4,500 & Ease Wants Slightly',
            summary: 'Set flexible spending to ₹4,000/mo and transfer ₹4,500 into the monsoon buffer.',
            immediateTradeOff: 'Balanced comfort today with moderate cushion ahead of slower months.',
            tags: ['Balanced', 'Seasonal'],
            effect: {
              monthsToAdvance: 1,
              discretionaryMonthlyOverrideInr: 4000,
              transferToEmergencyInr: 4500,
              consequenceSummary:
                'Built half the buffer while letting peak-month discretionary spending rise slightly.',
            },
          },
          {
            id: 's3-spend-peak',
            title: 'Spend Around Peak Earnings',
            summary: 'Raise flexible spending to ₹9,500/mo and add ₹0 to the monsoon reserve.',
            immediateTradeOff: 'Feels generous now; leaves limited cushion when earnings fall in Month 3.',
            tags: ['Shortfall risk', 'Peak bias'],
            effect: {
              monthsToAdvance: 1,
              discretionaryMonthlyOverrideInr: 9500,
              transferToEmergencyInr: 0,
              consequenceSummary:
                'Spending rose to match strong earnings, leaving only the opening ₹5,000 emergency reserve.',
            },
          },
        ],
        scheduledEvents: [],
        conceptCallout: {
          term: 'Peak-month illusion',
          explanation:
            'Basing recurring flexible spending on your highest earning month creates hidden pressure when normal or lean months return.',
        },
      },
      {
        id: 's3-urgent-expense',
        chapterId: 'ch-03-urgent',
        order: 2,
        monthIndex: 2,
        title: 'Month 2: ₹2,800 Scooter Repair (Income ₹30,000)',
        narrative:
          'Deliveries remain strong at ₹30,000, but worn scooter brakes need an immediate ₹2,800 repair before heavy rain starts.',
        prompt: 'How should the household absorb the ₹2,800 repair?',
        choices: [
          {
            id: 's3-repair-cash',
            title: 'Pay From Cash & Save ₹4,000',
            summary: 'Trim flexible spend to ₹2,000/mo, absorb the repair from cash, and add ₹4,000 to buffer.',
            immediateTradeOff: 'Keeps reserve growing strongly before Month 3 dip.',
            tags: ['Prepared', 'Cash absorbed'],
            effect: {
              monthsToAdvance: 1,
              discretionaryMonthlyOverrideInr: 2000,
              transferToEmergencyInr: 4000,
              autoCoverShortfallFromReserves: true,
              consequenceSummary:
                'Strong Month 2 cash flow covered the ₹2,800 brake repair while still topping up the buffer.',
            },
          },
          {
            id: 's3-repair-buffer',
            title: 'Use ₹2,800 From Emergency Fund',
            summary: 'Draw ₹2,800 from the reserve and maintain ₹3,500/mo flexible spending.',
            immediateTradeOff: 'Preserves liquid cash on hand while trimming reserve ahead of monsoon.',
            tags: ['Buffer draw', 'Cash steady'],
            effect: {
              monthsToAdvance: 1,
              discretionaryMonthlyOverrideInr: 3500,
              drawFromEmergencyInr: 2800,
              autoCoverShortfallFromReserves: true,
              consequenceSummary:
                'Drew down the emergency reserve early so liquid cash stayed steady before the slowdown.',
            },
          },
        ],
        scheduledEvents: [
          {
            id: 'evt-s3-brakes',
            monthIndex: 2,
            title: 'Urgent Scooter Brake Repair',
            description: 'Fictional ₹2,800 safety maintenance needed ahead of monsoon deliveries.',
            type: 'urgent_expense',
            amountInr: 2800,
            action: 'deduct_cash_with_shortfall',
          },
        ],
        conceptCallout: {
          term: 'Protecting working tools',
          explanation:
            'Timely upkeep preserves future earning capacity, and strong months are the gentlest time to pay for it.',
        },
      },
      {
        id: 's3-monsoon-dip',
        chapterId: 'ch-03-trough',
        order: 3,
        monthIndex: 4,
        title: 'Months 3–4: Heavy Monsoon Slowdown',
        narrative:
          'Heavy rains reduce fictional earnings to ₹11,500 in Month 3 and ₹12,000 in Month 4 — well below the ₹18,500 fixed essentials.',
        prompt: 'How should the household manage the two lean months?',
        choices: [
          {
            id: 's3-lean-trim',
            title: 'Trim Wants & Draw Buffer Smoothly',
            summary: 'Cut flexible spend to ₹500/mo and let reserves automatically bridge any shortfall.',
            immediateTradeOff: 'Lowest drawdown on savings; tightest temporary lifestyle.',
            tags: ['Resilient', 'Bridge shortfall'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 500,
              autoCoverShortfallFromReserves: true,
              consequenceSummary:
                'Tight flexible spending plus emergency reserve drawdowns smoothed the two lean months.',
            },
          },
          {
            id: 's3-lean-normal',
            title: 'Keep Wants Steady & Draw Buffer',
            summary: 'Hold flexible spend at ₹3,000/mo and rely on reserves to cover the larger gap.',
            immediateTradeOff: 'More comfortable lean months, steeper drop in emergency reserves.',
            tags: ['Comfort', 'Faster drawdown'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 3000,
              autoCoverShortfallFromReserves: true,
              consequenceSummary:
                'Higher discretionary spending drained more of the buffer during the slow income window.',
            },
          },
          {
            id: 's3-lean-no-draw',
            title: 'Refuse to Touch Emergency Fund',
            summary: 'Keep ₹3,500/mo flexible spending without drawing down reserves.',
            immediateTradeOff: 'Preserves the reserve label while creating an uncovered cash shortfall.',
            tags: ['Shortfall', 'Unfunded gap'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 3500,
              autoCoverShortfallFromReserves: false,
              consequenceSummary:
                'Holding reserves untouched during a deficit leaves an explicit uncovered shortfall while cash clamps at ₹0.',
            },
          },
        ],
        scheduledEvents: [
          {
            id: 'evt-s3-dip',
            monthIndex: 3,
            title: 'Monsoon Income Trough',
            description: 'Monthly earnings dip to ₹14,500 while fixed bills stay at ₹18,500.',
            type: 'income_dip',
            amountInr: -9500,
            action: 'note_only',
          },
        ],
        conceptCallout: {
          term: 'Cash runway',
          explanation:
            'Runway measures how many lean months existing cash plus reserves can cover without leaving essential bills unfunded.',
        },
      },
      {
        id: 's3-recovery-phase',
        chapterId: 'ch-03-recovery',
        order: 4,
        monthIndex: 6,
        title: 'Months 5–6: Recovery Arrives (₹25,000 → ₹29,000)',
        narrative:
          'Rains ease and fictional earnings climb back to ₹25,000 in Month 5 and ₹29,000 in Month 6. Choose how to rebuild before next year’s cycle.',
        prompt: 'What is the household’s priority during the recovery months?',
        choices: [
          {
            id: 's3-recover-rebuild',
            title: 'Rebuild Emergency Buffer (₹6,000)',
            summary: 'Hold flexible spend at ₹2,500/mo and restore ₹6,000 into emergency reserves.',
            immediateTradeOff: 'Fastest recovery of seasonal protection; modest discretionary comfort.',
            tags: ['Rebuild', 'Resilience'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 2500,
              transferToEmergencyInr: 6000,
              consequenceSummary:
                'Replenished the emergency reserve during recovery months so the next dip starts stronger.',
            },
          },
          {
            id: 's3-recover-split',
            title: 'Split Between Buffer & Savings',
            summary: 'Keep flexible spend at ₹3,500/mo, add ₹3,000 to emergency fund and ₹3,000 to savings.',
            immediateTradeOff: 'Moves forward on goals while gradually rebuilding the cushion.',
            tags: ['Balanced', 'Savings'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 3500,
              transferToEmergencyInr: 3000,
              transferToSavingsInr: 3000,
              consequenceSummary:
                'Divided recovery surplus evenly between rebuilding the buffer and starting general savings.',
            },
          },
          {
            id: 's3-recover-spend',
            title: 'Relax & Catch Up on Wants',
            summary: 'Raise flexible spend to ₹6,000/mo and leave reserves as-is.',
            immediateTradeOff: 'Immediate relief after lean months, slower recovery of safety margin.',
            tags: ['Lifestyle', 'Slower rebuild'],
            effect: {
              monthsToAdvance: 2,
              discretionaryMonthlyOverrideInr: 6000,
              consequenceSummary:
                'Enjoyed higher flexible spending during recovery, leaving the reserve smaller for future dips.',
            },
          },
        ],
        scheduledEvents: [
          {
            id: 'evt-s3-recover',
            monthIndex: 5,
            title: 'Post-Monsoon Earnings Recovery',
            description: 'Bookings rise back to ₹25,000 in Month 5 and ₹29,000 in Month 6.',
            type: 'income_surge',
            amountInr: 10000,
            action: 'note_only',
          },
        ],
        conceptCallout: {
          term: 'Cycle-based planning',
          explanation:
            'With seasonal earnings, recovery months exist not just for spending relief, but to replenish the bridge for the next dip.',
        },
      },
    ],
    debrief: {
      headline: 'Plan fixed bills around lean months, not the strongest month',
      plainLanguageSummary:
        'Across six fictional months of swingy income, early saving during dry season turned the monsoon dip from an uncovered shortfall into a planned drawdown.',
      keyTakeaways: [
        'Essential bills remain steady even when monthly earnings fall sharply.',
        'Cutting flexible wants temporarily stretches an emergency reserve further.',
        'Recovery months are the safest window to rebuild buffers before the next cycle.',
      ],
      habitsToPractice: [
        'Track your lowest realistic earning month separately from peak months.',
        'Separate urgent upkeep expenses from recurring lifestyle spending.',
      ],
      reflectionPrompt:
        'How many months of essential costs (₹18,500/mo) would make seasonal swings feel manageable?',
      nextStorySlug: 'tomorrow-costs-more',
      caveat: 'Fictional seasonal simulation for financial literacy education only.',
    },
  },
  {
    id: 'scn-04-tomorrow-costs-more',
    slug: 'tomorrow-costs-more',
    version: '2.0.0',
    order: 4,
    title: 'Tomorrow Costs More',
    subtitle: 'Inflation, future purchase costs, and real purchasing power',
    description:
      'A fictional learner saves ₹20,000 toward a future equipment purchase. Explore how illustrative annual inflation shifts both the future price tag and the real buying power of idle cash across time horizons.',
    priority: 'stretch',
    difficulty: 'Exploratory',
    durationMinutes: 4,
    mode: 'inflation',
    concepts: ['Inflation', 'Purchasing power', 'Time horizon', 'Nominal vs. real value'],
    learningOutcomes: [
      'Distinguish between a flat nominal balance and declining real purchasing power.',
      'Calculate how illustrative inflation compounds over 3, 5, and 10 years.',
      'Test how slightly higher or lower assumed inflation rates reshape a future target.',
    ],
    heroImage: '/images/story-tomorrow-costs.jpg',
    heroImageAlt:
      'Matte brushed-brass balance scale holding smooth wooden blocks on pale sage stone',
    isPublished: true,
    persona: {
      name: 'Devika Sen (fictional)',
      role: 'Final-Year Design Student',
      cityContext: 'Planning a fictional ₹20,000 equipment purchase',
      summary:
        'Currently holds ₹20,000 earmarked in goal savings plus ₹10,000 in spare cash. Explores hypothetical inflation scenarios without naming or recommending any real financial product.',
      isFictional: true,
    },
    assumptions: {
      currency: 'INR',
      currencySymbol: '₹',
      label: 'Illustrative multi-horizon purchasing-power comparison',
      horizonMonths: 60,
      monthlyIncomeBase: 0,
      monthlyEssentialExpenses: 0,
      monthlyFlexibleExpenses: 0,
      startingCashBalance: 10000,
      startingSavingsBuffer: 0,
      startingGoalBalance: 20000,
      goalTargetAmount: 20000,
      startingDebtBalance: 0,
      annualInterestRatePct: 0,
      annualInflationRatePct: 6,
      lateFeeAmount: 0,
      defaultMissedPaymentThreshold: 0,
      compoundingConvention: 'Zero deposit interest assumed so purchasing-power math stays isolated.',
      inflationConvention:
        'Future price = Current × (1 + i)^(Months/12). Real purchasing power = Nominal ÷ (1 + i)^Years. Example rates only — not forecasts.',
      caveats: [
        '4%, 6%, and 8% annual rates are hypothetical classroom assumptions, not predictions.',
        'Does not name, promote, or recommend any real investment product or return guarantee.',
      ],
    },
    chapters: [
      {
        id: 'ch-04-horizon',
        order: 1,
        title: 'Chapter 1: Time Horizon',
        summary: 'Compare the same ₹20,000 basket over 3, 5, or 10 years at 6% illustrative inflation.',
        learningFocus: 'Compounding time effect',
      },
      {
        id: 'ch-04-rate',
        order: 2,
        title: 'Chapter 2: Inflation Rate Sensitivity',
        summary: 'Shift the hypothetical annual rate to 4%, 6%, or 8% and watch future prices respond.',
        learningFocus: 'Rate sensitivity',
      },
      {
        id: 'ch-04-target',
        order: 3,
        title: 'Chapter 3: Nominal vs. Adjusted Target',
        summary: 'Compare keeping the ₹20,000 savings target fixed against adjusting upward toward future cost.',
        learningFocus: 'Planning in real terms',
      },
    ],
    steps: [
      {
        id: 's4-horizon',
        chapterId: 'ch-04-horizon',
        order: 1,
        monthIndex: 60,
        title: 'Choose a Time Horizon to Test',
        narrative:
          'Today’s fictional equipment basket costs ₹20,000. Starting from an illustrative 6% annual inflation rate, pick how far ahead Devika looks.',
        prompt: 'Which time horizon should the simulation calculate first?',
        choices: [
          {
            id: 's4-h-3yr',
            title: '3-Year Horizon (36 months)',
            summary: 'Inspect gentle short-to-medium term price drift at 6%/yr.',
            immediateTradeOff: 'Smaller nominal gap than longer horizons.',
            tags: ['3 years', 'Short horizon'],
            effect: {
              comparisonHorizonMonths: 36,
              comparisonInflationRatePct: 6,
              consequenceSummary:
                'Over 3 years at 6%/yr illustrative inflation, ₹20,000 in future cost climbs noticeably above today’s tag.',
            },
          },
          {
            id: 's4-h-5yr',
            title: '5-Year Horizon (60 months)',
            summary: 'See the mid-term gap between ₹20,000 nominal cash and future cost.',
            immediateTradeOff: 'Compounding begins adding thousands of nominal rupees to the target.',
            tags: ['5 years', 'Baseline'],
            effect: {
              comparisonHorizonMonths: 60,
              comparisonInflationRatePct: 6,
              consequenceSummary:
                'Over 5 years at 6%/yr illustrative inflation, compounding lifts the future basket cost above ₹26,700.',
            },
          },
          {
            id: 's4-h-10yr',
            title: '10-Year Horizon (120 months)',
            summary: 'Explore how a full decade amplifies even a modest assumed annual rate.',
            immediateTradeOff: 'Dramatic gap between flat nominal ₹20,000 and real purchasing power.',
            tags: ['10 years', 'Long horizon'],
            effect: {
              comparisonHorizonMonths: 120,
              comparisonInflationRatePct: 6,
              consequenceSummary:
                'Over 10 years at 6%/yr, compounding pushes the hypothetical price well past 1.75× today’s tag.',
            },
          },
        ],
        scheduledEvents: [
          {
            id: 'evt-s4-horizon',
            monthIndex: 60,
            title: 'Horizon Future Price Recalculated',
            description: 'Applied Future Price = Current × (1 + i)^(Months/12) using the chosen horizon.',
            type: 'inflation_shift',
            amountInr: 6,
            action: 'note_only',
          },
        ],
        conceptCallout: {
          term: 'Time compounds inflation too',
          explanation:
            'Just like interest, inflation compounds year upon year — longer goals drift much farther from today’s sticker price.',
        },
      },
      {
        id: 's4-rate',
        chapterId: 'ch-04-rate',
        order: 2,
        monthIndex: 60,
        title: 'Test Different Illustrative Inflation Rates',
        narrative:
          'Nobody knows future inflation precisely. Compare how a calmer 4%, baseline 6%, or elevated 8% hypothetical annual rate changes the selected horizon.',
        prompt: 'Which illustrative annual rate should we apply?',
        choices: [
          {
            id: 's4-r-4',
            title: '4% / yr (Lower example)',
            summary: 'Model slower hypothetical annual price growth.',
            immediateTradeOff: 'Preserves more purchasing power than higher assumed rates.',
            tags: ['4% example', 'Lower drift'],
            effect: {
              comparisonInflationRatePct: 4,
              consequenceSummary:
                'At an illustrative 4%/yr rate, erosion is gentler though still meaningful across multi-year goals.',
            },
          },
          {
            id: 's4-r-6',
            title: '6% / yr (Baseline example)',
            summary: 'Keep the middle classroom illustration.',
            immediateTradeOff: 'Clear steady rise in future price tag and fall in real value.',
            tags: ['6% example', 'Baseline'],
            effect: {
              comparisonInflationRatePct: 6,
              consequenceSummary:
                'At an illustrative 6%/yr rate, nominal ₹20,000 buys substantially less over the horizon.',
            },
          },
          {
            id: 's4-r-8',
            title: '8% / yr (Higher example)',
            summary: 'Stress-test the goal under faster hypothetical price growth.',
            immediateTradeOff: 'Sharpest drop in what idle nominal cash can purchase later.',
            tags: ['8% example', 'Stress test'],
            effect: {
              comparisonInflationRatePct: 8,
              consequenceSummary:
                'At an illustrative 8%/yr rate, real purchasing power falls steeply when cash sits idle.',
            },
          },
        ],
        scheduledEvents: [
          {
            id: 'evt-s4-rate',
            monthIndex: 60,
            title: 'Inflation Sensitivity Applied',
            description: 'Updated illustrative annual rate and recalculated future cost vs. real value.',
            type: 'inflation_shift',
            amountInr: 0,
            action: 'note_only',
          },
        ],
        conceptCallout: {
          term: 'Nominal vs. real purchasing power',
          explanation:
            'Nominal rupees show the printed balance; real purchasing power estimates what that balance buys in today’s prices.',
        },
      },
      {
        id: 's4-adjust',
        chapterId: 'ch-04-target',
        order: 3,
        monthIndex: 60,
        title: 'Adjusting the Savings Target',
        narrative:
          'Devika still has ₹10,000 in spare fictional cash alongside the ₹20,000 earmarked goal. Compare leaving the goal target flat against topping it up toward the inflation-adjusted price.',
        prompt: 'How should Devika frame the savings goal?',
        choices: [
          {
            id: 's4-keep-nominal',
            title: 'Keep ₹20,000 Goal Flat',
            summary: 'Leave spare ₹10,000 cash untouched and view the nominal-vs-real gap.',
            immediateTradeOff: 'Higher cash liquidity today, unclosed future price gap.',
            tags: ['Nominal target', 'Idle cash'],
            effect: {
              goalTargetAdjustToInflation: false,
              consequenceSummary:
                'The printed ₹20,000 balance stayed unchanged while the inflation-adjusted price gap stayed visible.',
            },
          },
          {
            id: 's4-adjust-real',
            title: 'Top Up Toward Inflation-Adjusted Cost',
            summary: 'Transfer spare cash into the goal to close as much of the higher future price as possible.',
            immediateTradeOff: 'Stronger protection against rising target cost; less cash left unallocated.',
            tags: ['Inflation aware', 'Real target'],
            effect: {
              goalTargetAdjustToInflation: true,
              consequenceSummary:
                'Transferred available cash toward the inflation-adjusted target cost so the gap narrowed transparently.',
            },
          },
        ],
        scheduledEvents: [],
        conceptCallout: {
          term: 'No product promises',
          explanation:
            'Understanding inflation helps learners set realistic goals without recommending or guaranteeing any real investment product.',
        },
      },
    ],
    debrief: {
      headline: 'Flat balances lose quiet buying power when prices drift upward',
      plainLanguageSummary:
        'Inflation acts slowly month by month, yet across 3, 5, or 10 years the difference between nominal rupees and real purchasing power becomes unmistakable.',
      keyTakeaways: [
        'Future cost depends on both the assumed annual inflation rate and the time horizon.',
        'Real purchasing power reveals what a printed balance actually buys in today’s terms.',
        'Planning with transparent hypothetical rates beats ignoring price changes completely.',
      ],
      habitsToPractice: [
        'Attach both a target year and a clear example inflation assumption to multi-year goals.',
        'Review nominal targets periodically rather than treating them as fixed forever.',
      ],
      reflectionPrompt:
        'Try replaying with 10 years at 8% vs. 3 years at 4% — which changed the gap more, time or rate?',
      nextStorySlug: 'the-4000-choice',
      caveat:
        'Hypothetical math illustration only. SplitUp never recommends real investment products or guarantees returns.',
    },
  },
];
