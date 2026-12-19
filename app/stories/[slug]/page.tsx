import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import {
  getPublishedScenarios,
  getScenarioBySlug,
} from '@/features/stories/data';
import { StoryPlayer } from '@/features/simulation/components/story-player';
import { GlassCard } from '@/components/ui/glass-card';
import { SubtleEntrance } from '@/components/animations/page-transition';
import { formatDuration, joinMetadata } from '@/lib/utils/format';

export function generateStaticParams() {
  return getPublishedScenarios().map((scenario) => ({ slug: scenario.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const scenario = getScenarioBySlug(slug);
  if (!scenario) {
    return { title: 'Story Not Found — SplitUp' };
  }
  return {
    title: `${scenario.title} — SplitUp`,
    description: scenario.description,
  };
}

export default async function StoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ autostart?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const scenario = getScenarioBySlug(slug);

  if (!scenario) {
    notFound();
  }

  const autoStart = query.autostart === '1';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 md:py-14">
      <SubtleEntrance className="space-y-10">
        <div className="space-y-4">
          <Link
            href="/stories"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-dark)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All stories
          </Link>

          <div className="grid items-center gap-8 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="space-y-3">
              <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                {joinMetadata([
                  `Story ${String(scenario.order).padStart(2, '0')}`,
                  scenario.difficulty,
                  formatDuration(scenario.durationMinutes),
                  scenario.priority === 'stretch' ? 'Stretch story' : 'Core story',
                ])}
              </p>
              <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-5xl">
                {scenario.title}
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-[var(--color-ink-secondary)] sm:text-lg">
                {scenario.description}
              </p>
              <div className="pt-1 text-xs text-[var(--color-ink-muted)]">
                <strong className="font-medium text-[var(--color-dark)]">
                  {scenario.persona.name}
                </strong>{' '}
                · {scenario.persona.role} · {scenario.persona.cityContext}
              </div>
            </div>

            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] shadow-[var(--shadow-card)]">
              <Image
                src={scenario.heroImage}
                alt={scenario.heroImageAlt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 38vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full interactive deterministic simulation player */}
        <StoryPlayer scenario={scenario} autoStart={autoStart} />

        {/* Chapters & learning focus */}
        <div className="grid gap-8 border-t border-[var(--color-border)] pt-10 lg:grid-cols-[1.2fr_0.8fr]">
          <section aria-labelledby="chapters-heading" className="space-y-4">
            <h2
              id="chapters-heading"
              className="text-2xl font-semibold text-[var(--color-dark)]"
            >
              Story chapters
            </h2>
            <ol className="divide-y divide-[var(--color-border)] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-solid)]">
              {scenario.chapters.map((chapter) => (
                <li key={chapter.id} className="p-5 space-y-1">
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    {chapter.learningFocus}
                  </p>
                  <h3 className="text-base font-semibold text-[var(--color-dark)]">
                    {chapter.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                    {chapter.summary}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="outcomes-heading" className="space-y-4">
            <h2
              id="outcomes-heading"
              className="text-2xl font-semibold text-[var(--color-dark)]"
            >
              What you will practice
            </h2>
            <GlassCard tone="soft" className="space-y-4">
              <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                {scenario.learningOutcomes.map((outcome) => (
                  <li
                    key={outcome}
                    className="flex items-start gap-3 border-b border-[var(--color-border)] pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <span className="mt-0.5 font-mono text-xs text-[var(--color-primary)]">
                      —
                    </span>
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
              <p className="border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-ink-muted)]">
                {scenario.persona.summary}
              </p>
            </GlassCard>
          </section>
        </div>
      </SubtleEntrance>
    </div>
  );
}
