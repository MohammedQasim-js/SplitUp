import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPublishedScenarios,
  getScenarioBySlug,
  filterScenariosByPriority,
} from '../features/stories/data';
import { formatINR, formatPercent, joinMetadata } from '../lib/utils/format';
import { parseServerEnv, getFeatureFlags } from '../lib/validation/env';

test('all four FIN02 scenarios are published with unique slugs and valid versions', () => {
  const scenarios = getPublishedScenarios();
  assert.equal(scenarios.length, 4);

  const slugs = new Set(scenarios.map((s) => s.slug));
  assert.equal(slugs.size, 4);

  for (const scenario of scenarios) {
    assert.ok(scenario.version.length > 0, `${scenario.slug} must have a version`);
    assert.equal(scenario.persona.isFictional, true, `${scenario.slug} persona must be fictional`);
    assert.ok(scenario.assumptions.caveats.length > 0, `${scenario.slug} must label caveats`);
    assert.ok(scenario.steps.length > 0, `${scenario.slug} must define at least one step`);
    assert.ok(scenario.debrief.reflectionPrompt.length > 0, `${scenario.slug} must have a reflection prompt`);
  }
});

test('priority filtering separates core and stretch scenarios accurately', () => {
  const scenarios = getPublishedScenarios();
  assert.equal(filterScenariosByPriority(scenarios, 'all').length, 4);
  assert.equal(filterScenariosByPriority(scenarios, 'core').length, 3);
  assert.equal(filterScenariosByPriority(scenarios, 'stretch').length, 1);
});

test('getScenarioBySlug resolves valid stories and returns undefined for unknown slugs', () => {
  const story = getScenarioBySlug('the-4000-choice');
  assert.equal(story?.title, 'The ₹4,000 Choice');
  assert.equal(getScenarioBySlug('non-existent-story'), undefined);
});

test('formatINR, formatPercent, and joinMetadata format outputs consistently', () => {
  assert.equal(formatINR(4000), '₹4,000');
  assert.equal(formatINR(-5200), '-₹5,200');
  assert.equal(formatPercent(24), '24%');
  assert.equal(formatPercent(6.25, 1), '6.3%');
  assert.equal(joinMetadata(['Core', undefined, '4 min']), 'Core · 4 min');
});

test('parseServerEnv treats optional Supabase and OpenRouter keys as disabled by default', () => {
  const env = parseServerEnv({ NODE_ENV: 'test', OPENROUTER_API_KEY: '' });
  assert.equal(env.OPENROUTER_API_KEY, undefined);
  assert.equal(env.OPENROUTER_MODEL, 'google/gemma-4-26b-a4b-it:free');

  const flags = getFeatureFlags(env);
  assert.equal(flags.supabaseConfigured, false);
  assert.equal(flags.openRouterConfigured, false);
});
