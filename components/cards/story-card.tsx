'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import type { ScenarioDefinition } from '@/types/scenario';
import { formatDuration, joinMetadata } from '@/lib/utils/format';

export interface StoryCardProps {
  scenario: ScenarioDefinition;
  compact?: boolean;
  priority?: boolean;
}

const WORLD_SCENE_LABEL: Record<ScenarioDefinition['mode'], string> = {
  cashflow: 'Floating savings island',
  debt: 'Mountain pathway',
  seasonal: 'Seasonal monsoon basin',
  inflation: 'Growing cityscape',
};

export function StoryCard({ scenario, compact = false, priority = false }: StoryCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const indexLabel = String(scenario.order).padStart(2, '0');
  const metadataLine = joinMetadata([
    scenario.difficulty,
    formatDuration(scenario.durationMinutes),
    scenario.priority === 'stretch' ? 'Stretch story' : undefined,
  ]);

  return (
    <Link
      href={`/stories/${scenario.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[rgba(255,255,255,0.78)] shadow-[var(--shadow-soft)] backdrop-blur-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--color-surface-muted)]">
        {!imageFailed ? (
          <Image
            src={scenario.heroImage}
            alt={scenario.heroImageAlt}
            fill
            priority={priority}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 45vw"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#d5e4de_0%,#a9cdb8_100%)] p-6 text-center">
            <span className="font-[family-name:var(--font-display)] text-lg text-[var(--color-dark)]">
              {scenario.title}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <p className="font-mono text-[11px] tracking-[0.03em] text-[var(--color-ink-muted)] tabular-nums">
          Story {indexLabel} · {metadataLine} · {WORLD_SCENE_LABEL[scenario.mode]}
        </p>

        <h3 className="mt-2 text-xl font-semibold leading-snug text-[var(--color-dark)]">
          {scenario.title}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
          {compact ? scenario.subtitle : scenario.description}
        </p>

        <p className="mt-4 text-xs text-[var(--color-ink-muted)]">
          {joinMetadata(scenario.concepts.slice(0, 3))}
        </p>

        <div className="mt-auto pt-5 flex items-center justify-between gap-4 border-t border-[var(--color-border)] text-xs">
          <span className="text-[var(--color-ink-muted)]">
            {scenario.persona.name} · {scenario.persona.cityContext}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[var(--color-dark)] transition-transform duration-150 group-hover:translate-x-0.5">
            Start Story
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
