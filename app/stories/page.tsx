import type { Metadata } from 'next';
import { getPublishedScenarios } from '@/features/stories/data';
import { StoryCatalogClient } from '@/features/stories/components/story-catalog-client';
import { SubtleEntrance } from '@/components/animations/page-transition';

export const metadata: Metadata = {
  title: 'Explore Stories — SplitUp',
  description:
    'Browse fictional money-choice stories covering monthly surpluses, interest and late fees, seasonal income, and inflation.',
};

export default function StoriesPage() {
  const scenarios = getPublishedScenarios();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 md:py-16">
      <SubtleEntrance className="space-y-10">
        <header className="max-w-2xl space-y-3">
          <p className="text-sm font-medium text-[var(--color-primary)]">
            Scenario catalogue
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-dark)] sm:text-5xl">
            Explore fictional money stories
          </h1>
          <p className="text-base leading-relaxed text-[var(--color-ink-secondary)]">
            Choose any scenario to inspect its starting balance, fictional persona, and
            clearly labelled assumptions. No account is required to browse or start.
          </p>
        </header>

        <StoryCatalogClient scenarios={scenarios} />
      </SubtleEntrance>
    </div>
  );
}
