import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getScenarioBySlug } from '../features/stories/data';
import { simulateFullPath } from '../lib/simulation';
import {
  mergeCompletedConcepts,
  replaySessionFromChoices,
  resolveCanonicalScenario,
} from '../lib/supabase/replay';
import {
  importGuestProgressSchema,
  sanitizeNextPath,
  simulationChoiceBodySchema,
  startSimulationSchema,
  updateProfileSchema,
} from '../lib/validation/supabase';

test('Supabase SQL migration defines all four tables, least-privilege grants, and strict RLS', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/202612190001_splitup_init.sql'
  );
  const sql = fs.readFileSync(migrationPath, 'utf8').toLowerCase();

  for (const table of ['profiles', 'simulation_runs', 'simulation_choices', 'learning_progress']) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${table}\\b`));
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`));
    assert.match(sql, new RegExp(`revoke all on table public\\.${table} from public, anon, authenticated`));
  }

  assert.match(sql, /unique \(run_id, step_id\)/);
  assert.match(sql, /unique \(run_id, choice_order\)/);
  assert.match(sql, /unique \(user_id, story_id\)/);
  assert.match(sql, /references auth\.users\(id\) on delete cascade/);
  assert.match(sql, /\(select auth\.uid\(\)\)\s*=\s*user_id/);
  assert.match(sql, /\(select auth\.uid\(\)\)\s*=\s*id/);
});

test('Supabase validation schemas strip untrusted client balances and reject malformed inputs', () => {
  const validStart = startSimulationSchema.safeParse({
    storyId: 'story-4000-choice',
    storyVersion: '2.0.0',
    user_id: 'attacker-id',
    availableCashPaise: 99999999,
  });
  assert.equal(validStart.success, true);
  assert.equal('user_id' in validStart.data, false);
  assert.equal('availableCashPaise' in validStart.data, false);

  const validChoice = simulationChoiceBodySchema.safeParse({
    runId: '11111111-1111-4111-8111-111111111111',
    stepId: 'c1-allocate',
    choiceId: 'c1-balanced',
    balance: 999999,
    user_id: 'spoofed-user',
  });
  assert.equal(validChoice.success, true);
  assert.equal('balance' in validChoice.data, false);
  assert.equal('user_id' in validChoice.data, false);

  const badChoice = simulationChoiceBodySchema.safeParse({
    runId: 'not-a-uuid',
    stepId: 'c1-allocate',
    choiceId: 'c1-balanced',
  });
  assert.equal(badChoice.success, false);

  const badImport = importGuestProgressSchema.safeParse({ runs: [] });
  assert.equal(badImport.success, false);

  const badProfile = updateProfileSchema.safeParse({ displayName: 'x'.repeat(120) });
  assert.equal(badProfile.success, false);
});

test('sanitizeNextPath prevents open redirects to external URLs', () => {
  assert.equal(sanitizeNextPath('/dashboard'), '/dashboard');
  assert.equal(sanitizeNextPath('/stories/the-4000-choice'), '/stories/the-4000-choice');
  assert.equal(sanitizeNextPath('https://evil.example/steal'), '/dashboard');
  assert.equal(sanitizeNextPath('//evil.example/steal'), '/dashboard');
  assert.equal(sanitizeNextPath('\\evil'), '/dashboard');
  assert.equal(sanitizeNextPath(undefined), '/dashboard');
});

test('replaySessionFromChoices reproduces authoritative state purely from ordered choice rows', () => {
  const scenario = getScenarioBySlug('the-4000-choice');
  assert.ok(scenario);
  assert.equal(resolveCanonicalScenario({ storyId: scenario.id })?.slug, scenario.slug);

  const choiceIds = scenario.steps.map((step) => step.choices[0].id);
  const direct = simulateFullPath(scenario, choiceIds, 'run-replay-check', '2026-12-19T00:00:00.000Z');

  const replayed = replaySessionFromChoices({
    runId: 'run-replay-check',
    scenario,
    startedAt: '2026-12-19T00:00:00.000Z',
    choices: scenario.steps.map((step, idx) => ({
      step_id: step.id,
      choice_id: choiceIds[idx],
      choice_order: idx + 1,
      created_at: '2026-12-19T00:00:00.000Z',
    })).reverse(), // Deliberately reversed to verify ordering by choice_order
  });

  assert.equal(replayed.stage, 'COMPLETE');
  assert.deepEqual(replayed.state, direct.finalState);
  assert.deepEqual(
    mergeCompletedConcepts(['Budgeting', 'Liquidity'], ['Liquidity', 'Inflation']),
    ['Budgeting', 'Liquidity', 'Inflation']
  );
});
