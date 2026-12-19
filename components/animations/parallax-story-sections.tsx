'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { CloudRain, Compass, Layers, PiggyBank, TrendingUp, BarChart3, Sparkles, GitBranch } from 'lucide-react';
import { usePrefersReducedMotion } from '@/hooks/use-reduced-motion';
import { Reveal } from './reveal';
import { cn } from '@/lib/utils';

const subscribeNoop = () => () => {};
const getHydratedSnapshot = () => true;
const getHydratedServerSnapshot = () => false;

const PROBLEM_CARDS = [
  {
    id: 'savings',
    label: '01 · SAVINGS & EMERGENCIES',
    title: 'An unexpected bill arrives right after payday',
    body: 'Splitting surplus cash between goals and a dedicated emergency reserve determines whether a repair becomes a calm transfer or a setback.',
    icon: PiggyBank,
    depth: -18,
  },
  {
    id: 'interest',
    label: '02 · ACCUMULATING INTEREST',
    title: 'Waiting turns small balances into steeper climbs',
    body: 'Illustrative monthly compounding and late charges grow silently when payments are delayed across consecutive cycles.',
    icon: TrendingUp,
    depth: 22,
  },
  {
    id: 'income',
    label: '03 · IRREGULAR INCOME',
    title: 'Strong months have to carry the monsoon dips',
    body: 'When earnings fluctuate from ₹32,000 to ₹11,500, cash-flow timing matters just as much as total annual income.',
    icon: CloudRain,
    depth: -14,
  },
  {
    id: 'inflation',
    label: '04 · PURCHASING POWER',
    title: 'The same rupees buy less in tomorrow’s city',
    body: 'Even steady savings lose ground against rising prices when long-term goals are planned only in today’s numbers.',
    icon: Layers,
    depth: 20,
  },
] as const;

export function ProblemParallaxSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    getHydratedSnapshot,
    getHydratedServerSnapshot
  );
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const yOffsetA = useTransform(scrollYProgress, [0, 1], [-22, 22]);
  const yOffsetB = useTransform(scrollYProgress, [0, 1], [24, -24]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="problem-heading"
      className="border-t border-[var(--color-border)] py-20 md:py-24"
    >
      <Reveal className="max-w-2xl space-y-3">
        <p className="text-sm font-medium text-[var(--color-primary)]">The problem</p>
        <h2
          id="problem-heading"
          className="text-3xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-4xl"
        >
          Some financial lessons are understood only after experiencing their consequences.
        </h2>
        <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)] sm:text-base">
          Static rules fade quickly. Stepping through fictional trade-offs lets you watch
          buffers shrink, debt compound, and prices drift over time.
        </p>
      </Reveal>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {PROBLEM_CARDS.map((card, index) => {
          const Icon = card.icon;
          const parallaxStyle =
            !isHydrated || prefersReducedMotion
              ? undefined
              : { y: index % 2 === 0 ? yOffsetA : yOffsetB };

          return (
            <motion.article
              key={card.id}
              style={parallaxStyle}
              className="glass-panel rounded-[var(--radius-xl)] p-6 sm:p-7 transition-shadow duration-200 hover:shadow-[var(--shadow-card)]"
            >
              <div className="flex items-start justify-between gap-4">
                <p className="font-mono text-[11px] tracking-[0.04em] text-[var(--color-primary)]">
                  {card.label}
                </p>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.72)] text-[var(--color-dark)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-4 text-xl font-semibold text-[var(--color-dark)]">{card.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                {card.body}
              </p>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

const EXPERIENCE_STAGES = [
  {
    id: 'discover',
    step: '01',
    label: 'DISCOVER',
    title: 'Meet a relatable fictional situation',
    summary:
      'Every story opens with clear starting cash, household essentials, and explicitly stated illustrative assumptions — no hidden math.',
    detail: 'Example: Starting with ₹6,500 cash and a ₹2,500 emergency reserve before a ₹4,000 surplus arrives.',
    icon: Compass,
  },
  {
    id: 'choose',
    step: '02',
    label: 'CHOOSE',
    title: 'Weigh trade-offs before events unfold',
    summary:
      'Pick between competing priorities — building safety cushions, paying down debt, saving for goals, or keeping liquidity handy.',
    detail: 'Each choice card highlights the immediate trade-off in plain English without lecturing.',
    icon: GitBranch,
  },
  {
    id: 'simulate',
    step: '03',
    label: 'SIMULATE',
    title: 'Watch deterministic monthly outcomes update',
    summary:
      'A pure integer-paise engine advances the calendar, applies scripted surprises, and updates both the 3D world and timeline bars.',
    detail: 'Money transferred into savings never double-counts — every rupee is tracked in the ledger.',
    icon: BarChart3,
  },
  {
    id: 'reflect',
    step: '04',
    label: 'REFLECT',
    title: 'Compare the path you didn’t take',
    summary:
      'Review an alternative run side by side, inspect every ledger line, and keep one practical habit worth remembering.',
    detail: 'No scores or shaming — just transparent cause and effect you can replay anytime.',
    icon: Sparkles,
  },
] as const;

export function ExperiencePathSection() {
  const [activeId, setActiveId] = useState<(typeof EXPERIENCE_STAGES)[number]['id']>('discover');
  const prefersReducedMotion = usePrefersReducedMotion();
  const activeStage = EXPERIENCE_STAGES.find((stage) => stage.id === activeId) ?? EXPERIENCE_STAGES[0];
  const ActiveIcon = activeStage.icon;

  return (
    <section
      aria-labelledby="experience-heading"
      className="border-t border-[var(--color-border)] py-20 md:py-24"
    >
      <Reveal className="max-w-2xl space-y-3">
        <p className="text-sm font-medium text-[var(--color-primary)]">The SplitUp experience</p>
        <h2
          id="experience-heading"
          className="text-3xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-4xl"
        >
          Don&apos;t just read about money. Experience your decisions.
        </h2>
      </Reveal>

      <div className="mt-10 grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <div
          role="tablist"
          aria-label="SplitUp learning stages"
          className="flex flex-col gap-2.5"
        >
          {EXPERIENCE_STAGES.map((stage) => {
            const selected = stage.id === activeId;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(stage.id)}
                className={cn(
                  'flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border px-5 py-4 text-left transition-all duration-150 cursor-pointer',
                  selected
                    ? 'border-[var(--color-dark)] bg-[var(--color-dark)] text-[#f2f7f5] shadow-[var(--shadow-card)]'
                    : 'border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.72)] text-[var(--color-dark)] hover:bg-white'
                )}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={cn(
                      'font-mono text-xs tabular-nums',
                      selected ? 'text-[#a9cdb8]' : 'text-[var(--color-primary)]'
                    )}
                  >
                    {stage.step}
                  </span>
                  <span className="font-mono text-sm font-semibold tracking-[0.04em]">
                    {stage.label}
                  </span>
                </div>
                <span
                  className={cn(
                    'text-xs',
                    selected ? 'text-[#cfe3dc]' : 'text-[var(--color-ink-muted)]'
                  )}
                >
                  {selected ? 'Active' : 'Explore'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="glass-panel rounded-[var(--radius-xl)] p-7 sm:p-9 min-h-[250px] flex flex-col justify-between">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStage.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent-soft)] text-[var(--color-dark)]">
                  <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="font-mono text-xs tracking-[0.05em] text-[var(--color-primary)]">
                  STEP {activeStage.step} · {activeStage.label}
                </p>
              </div>
              <h3 className="text-2xl font-semibold text-[var(--color-dark)]">
                {activeStage.title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)] sm:text-base">
                {activeStage.summary}
              </p>
              <p className="border-t border-[var(--color-border)] pt-4 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                {activeStage.detail}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
