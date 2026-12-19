import { SCENARIO_DEFINITIONS } from '@/features/stories/data';
import {
  applyChoiceAndAdvance,
  createSimulationSession,
} from '@/lib/simulation';
import type { ScenarioDefinition, SimulationSession } from '@/types/scenario';

export interface StoredChoiceRow {
  step_id: string;
  choice_id: string;
  choice_order: number;
  created_at?: string;
}

export function resolveCanonicalScenario(params: {
  storyId?: string;
  slug?: string;
}): ScenarioDefinition | undefined {
  const { storyId, slug } = params;
  return SCENARIO_DEFINITIONS.find(
    (scenario) =>
      scenario.isPublished &&
      ((storyId && scenario.id === storyId) || (slug && scenario.slug === slug))
  );
}

/**
 * Pure server-side reconstruction: replays ordered choice rows from the database
 * through the deterministic integer-paise engine so client-submitted or tampered
 * JSON snapshots are never trusted as the source of truth.
 */
export function replaySessionFromChoices(params: {
  runId: string;
  scenario: ScenarioDefinition;
  choices: StoredChoiceRow[];
  startedAt: string;
}): SimulationSession {
  const { runId, scenario, choices, startedAt } = params;
  let session = createSimulationSession(scenario, runId, startedAt);

  const ordered = [...choices].sort((a, b) => a.choice_order - b.choice_order);
  for (const row of ordered) {
    session = applyChoiceAndAdvance(
      scenario,
      session,
      row.step_id,
      row.choice_id,
      `${runId}-${row.step_id}-${row.choice_id}`,
      row.created_at ?? startedAt
    );
  }

  return session;
}

export function mergeCompletedConcepts(
  existing: unknown,
  additions: string[]
): string[] {
  const base = Array.isArray(existing)
    ? existing.filter((item): item is string => typeof item === 'string')
    : [];
  return Array.from(new Set([...base, ...additions])).slice(0, 64);
}
