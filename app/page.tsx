import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getPublishedScenarios } from '@/features/stories/data';
import { StoryCard } from '@/components/cards/story-card';
import { HeroWorldScene } from '@/components/three/HeroWorldScene';
import {
  ExperiencePathSection,
  ProblemParallaxSection,
} from '@/components/animations/parallax-story-sections';
import { Reveal } from '@/components/animations/reveal';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const HOW_IT_WORKS_STEPS = [
  {
    index: '01',
    title: 'Pick a fictional character',
    description:
      'Choose a story about surplus cash, compounding debt, seasonal income, or rising prices.',
  },
  {
    index: '02',
    title: 'Understand the situation',
    description:
      'Inspect the starting balance, monthly essentials, and clearly labelled illustrative assumptions.',
  },
  {
    index: '03',
    title: 'Make a financial choice',
    description:
      'Weigh everyday trade-offs before seeing what scripted event unfolds in the next chapter.',
  },
  {
    index: '04',
    title: 'Watch the simulated timeline',
    description:
      'Follow deterministic cash-flow updates across months inside the 3D scene and timeline chart.',
  },
  {
    index: '05',
    title: 'Learn from the outcome',
    description:
      'Compare the alternative path side by side and leave with one practical habit to reflect on.',
  },
];

export default function HomePage() {
  const scenarios = getPublishedScenarios();

  return (
    <div className="mx-auto max-w-6xl overflow-x-clip px-4 sm:px-6 lg:px-8">
      <section className="py-12 md:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12">
          <div className="min-w-0 space-y-6">
            <p className="font-mono text-xs tracking-[0.05em] text-[var(--color-primary)]">
              STORY-BASED MONEY-CHOICE SIMULATOR
            </p>

            <h1 className="text-[clamp(2.45rem,4.6vw,4.05rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[var(--color-dark)]">
              Every money choice creates a different tomorrow.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--color-ink-secondary)] sm:text-lg">
              Step into interactive financial stories. Make decisions. Experience the
              consequences. Build better financial habits.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/stories/the-4000-choice"
                className={cn(buttonVariants({ variant: 'primary', size: 'lg' }))}
              >
                Explore Your First Story
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/stories"
                className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }))}
              >
                Browse All Stories
              </Link>
            </div>

            <p className="text-xs text-[var(--color-ink-muted)]">
              No account required · Indian Rupee examples · Education, not financial advice
            </p>
          </div>

          <div className="relative h-[320px] w-full min-w-0 sm:h-[380px] lg:h-[440px]">
            <HeroWorldScene className="h-full w-full" />
          </div>
        </div>
      </section>

      <ProblemParallaxSection />

      <ExperiencePathSection />

      <section
        aria-labelledby="story-world-heading"
        className="border-t border-[var(--color-border)] py-20 md:py-24"
      >
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl space-y-2">
            <p className="text-sm font-medium text-[var(--color-primary)]">Story world</p>
            <h2
              id="story-world-heading"
              className="text-3xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-4xl"
            >
              Four interactive worlds to step into
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)] sm:text-base">
              Each story pairs a distinct 3D environment with transparent, reproducible math.
            </p>
          </div>
          <Link
            href="/stories"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[var(--color-dark)] underline-offset-4 hover:underline whitespace-nowrap"
          >
            View all stories
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {scenarios.map((scenario, idx) => (
            <Reveal key={scenario.id} delay={idx * 0.06}>
              <StoryCard scenario={scenario} compact />
            </Reveal>
          ))}
        </div>
      </section>

      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="scroll-mt-24 border-t border-[var(--color-border)] py-20 md:py-24"
      >
        <Reveal className="max-w-2xl space-y-3">
          <p className="text-sm font-medium text-[var(--color-primary)]">How it works</p>
          <h2
            id="how-it-works-heading"
            className="text-3xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-4xl"
          >
            Five calm steps from choice to clarity
          </h2>
        </Reveal>

        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {HOW_IT_WORKS_STEPS.map((stage, idx) => (
            <li
              key={stage.index}
              className="flex h-full flex-col border-t-2 border-[var(--color-border-strong)] pt-5"
            >
              <Reveal delay={idx * 0.05} className="flex h-full flex-col">
                <span className="font-mono text-xs tabular-nums text-[var(--color-primary)]">
                  {stage.index}
                </span>
                <h3 className="mt-2 font-[family-name:var(--font-sans)] text-base font-semibold text-[var(--color-dark)]">
                  {stage.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {stage.description}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="final-cta-heading"
        className="border-t border-[var(--color-border)] py-16 md:py-24"
      >
        <Reveal>
          <div className="glass-panel rounded-[var(--radius-xl)] p-8 text-center sm:p-14">
            <p className="font-mono text-xs tracking-[0.05em] text-[var(--color-primary)]">
              FREE · GUEST-FIRST · TRANSPARENT MATH
            </p>
            <h2
              id="final-cta-heading"
              className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-5xl"
            >
              Your next decision is a chance to learn.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--color-ink-secondary)] sm:text-base">
              Pick a fictional scenario, test different decisions safely, and explore how
              small habits compound across months and years.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/stories"
                className={cn(buttonVariants({ variant: 'primary', size: 'lg' }))}
              >
                Start Learning
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/disclaimer"
                className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }))}
              >
                Read Disclaimer
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
