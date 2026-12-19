'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { ScenarioDefinition, ScenarioPriority } from '@/types/scenario';
import { filterScenariosByPriority } from '@/features/stories/data';
import { StoryCard } from '@/components/cards/story-card';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/form-controls';
import { EmptyState } from '@/components/ui/states';
import { cn } from '@/lib/utils';

type FilterOption = 'all' | ScenarioPriority;

const FILTER_TABS: Array<{ value: FilterOption; label: string }> = [
  { value: 'all', label: 'All stories' },
  { value: 'core', label: 'Core stories' },
  { value: 'stretch', label: 'Stretch story' },
];

export function StoryCatalogClient({
  scenarios,
}: {
  scenarios: ScenarioDefinition[];
}) {
  const [priority, setPriority] = useState<FilterOption>('all');
  const [query, setQuery] = useState('');

  const filteredScenarios = useMemo(() => {
    const byPriority = filterScenariosByPriority(scenarios, priority);
    const normalized = query.trim().toLowerCase();
    if (!normalized) return byPriority;

    return byPriority.filter(
      (scenario) =>
        scenario.title.toLowerCase().includes(normalized) ||
        scenario.subtitle.toLowerCase().includes(normalized) ||
        scenario.description.toLowerCase().includes(normalized) ||
        scenario.concepts.some((concept) =>
          concept.toLowerCase().includes(normalized)
        )
    );
  }, [priority, query, scenarios]);

  const handleReset = () => {
    setPriority('all');
    setQuery('');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="Filter stories by category"
          className="inline-flex w-fit items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[rgba(255,255,255,0.58)] p-1"
        >
          {FILTER_TABS.map((tab) => {
            const active = priority === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPriority(tab.value)}
                className={cn(
                  'whitespace-nowrap shrink-0 rounded-[var(--radius-sm)] px-3.5 py-2 text-xs font-medium transition-all duration-150 cursor-pointer',
                  active
                    ? 'bg-[var(--color-dark)] text-[#f2f7f5] shadow-[var(--shadow-soft)]'
                    : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-dark)]'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <label htmlFor="story-search" className="sr-only">
            Search stories or concepts
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
            aria-hidden="true"
          />
          <TextInput
            id="story-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search stories or concepts"
            className="pl-9"
          />
        </div>
      </div>

      <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
        Showing {filteredScenarios.length} of {scenarios.length} fictional scenarios
      </p>

      {filteredScenarios.length === 0 ? (
        <EmptyState
          title="No matching stories"
          description="Try clearing your search term or switching back to all stories to explore every fictional scenario."
          action={
            <Button variant="secondary" size="sm" onClick={handleReset}>
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filteredScenarios.map((scenario, index) => (
            <StoryCard
              key={scenario.id}
              scenario={scenario}
              priority={index === 0}
            />
          ))}
        </div>
      )}
    </div>
  );
}
