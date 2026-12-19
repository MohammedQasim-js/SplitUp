import { SCENARIO_DEFINITIONS } from './scenarios';
import type { ScenarioDefinition, ScenarioPriority } from '@/types/scenario';

export { SCENARIO_DEFINITIONS };

export function getPublishedScenarios(): ScenarioDefinition[] {
  return SCENARIO_DEFINITIONS.filter((scenario) => scenario.isPublished).sort(
    (a, b) => a.order - b.order
  );
}

export function getScenarioBySlug(slug: string): ScenarioDefinition | undefined {
  return SCENARIO_DEFINITIONS.find(
    (scenario) => scenario.isPublished && scenario.slug === slug
  );
}

export function filterScenariosByPriority(
  scenarios: ScenarioDefinition[],
  priority: 'all' | ScenarioPriority
): ScenarioDefinition[] {
  if (priority === 'all') {
    return scenarios;
  }
  return scenarios.filter((scenario) => scenario.priority === priority);
}
