import type { SupabaseClient, User } from '@supabase/supabase-js';
import {
  buildSimulationResult,
  createSimulationSession,
  simulateFullPath,
} from '@/lib/simulation';
import {
  createStoredRun,
  getStoredRun,
  saveStoredRun,
} from '@/lib/simulation/run-store';
import type {
  CompletedRunSummary,
  ScenarioDefinition,
  SimulationSession,
} from '@/types/scenario';
import { isSupabaseConfigured } from './config';
import { createSupabaseServerClient } from './server';
import {
  mergeCompletedConcepts,
  replaySessionFromChoices,
  resolveCanonicalScenario,
} from './replay';
import type { Database, Json } from './types';

export type PersistenceMode = 'supabase' | 'guest';

export interface AuthSessionContext {
  configured: boolean;
  supabase: SupabaseClient<Database> | null;
  user: User | null;
  authError?: string;
}

export async function getAuthContext(): Promise<AuthSessionContext> {
  if (!isSupabaseConfigured()) {
    return { configured: false, supabase: null, user: null };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { configured: false, supabase: null, user: null };
  }

  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      // Missing/expired cookie simply means unauthenticated guest mode.
      return { configured: true, supabase, user: null, authError: error.message };
    }
    return { configured: true, supabase, user: data.user ?? null };
  } catch (err) {
    return {
      configured: true,
      supabase,
      user: null,
      authError: err instanceof Error ? err.message : 'Unable to reach auth service.',
    };
  }
}

export function isDatabaseUnavailableError(message: string): boolean {
  return /(fetch failed|network|econnrefused|timeout|relation .* does not exist|schema cache)/i.test(
    message
  );
}

export async function startSimulationWithPersistence(
  scenario: ScenarioDefinition,
  auth: AuthSessionContext
): Promise<{ session: SimulationSession; persistenceMode: PersistenceMode; warning?: string }> {
  // Always keep a clean initial state from the canonical scenario.
  if (auth.supabase && auth.user) {
    const nowIso = new Date().toISOString();
    const draftId = crypto.randomUUID();
    const initialSession = createSimulationSession(scenario, draftId, nowIso);
    const firstStepId = scenario.steps[0]?.id ?? null;

    const { data, error } = await auth.supabase
      .from('simulation_runs')
      .insert({
        id: draftId,
        user_id: auth.user.id, // Always derived from verified session
        story_id: scenario.id,
        story_version: scenario.version,
        status: 'in_progress',
        current_step_id: firstStepId,
        initial_state: initialSession.state as unknown as Json,
        assumptions: scenario.assumptions as unknown as Json,
        started_at: nowIso,
      })
      .select('id')
      .single();

    if (!error && data) {
      saveStoredRun(initialSession);
      return { session: initialSession, persistenceMode: 'supabase' };
    }

    // Fail gracefully into guest in-memory mode if database table/connection isn't ready yet.
    const guestSession = createStoredRun(scenario);
    return {
      session: guestSession,
      persistenceMode: 'guest',
      warning: error?.message
        ? 'Cloud save is temporarily unavailable; continuing in guest mode.'
        : undefined,
    };
  }

  const guestSession = createStoredRun(scenario);
  return { session: guestSession, persistenceMode: 'guest' };
}

export async function loadAuthorizedRun(
  runId: string,
  auth: AuthSessionContext
): Promise<
  | {
      found: true;
      session: SimulationSession;
      scenario: ScenarioDefinition;
      persistenceMode: PersistenceMode;
      status: 'in_progress' | 'completed' | 'abandoned';
    }
  | { found: false; forbidden: boolean; error?: string }
> {
  // 1. Authenticated user: verify ownership against Supabase RLS first.
  if (auth.supabase && auth.user) {
    const { data: runRow, error: runErr } = await auth.supabase
      .from('simulation_runs')
      .select('id, user_id, story_id, story_version, status, started_at')
      .eq('id', runId)
      .maybeSingle();

    if (runErr) {
      return { found: false, forbidden: false, error: runErr.message };
    }

    if (runRow) {
      // Explicit ownership check in addition to RLS.
      if (runRow.user_id !== auth.user.id) {
        return { found: false, forbidden: true, error: 'You do not have access to this run.' };
      }

      const scenario = resolveCanonicalScenario({ storyId: runRow.story_id });
      if (!scenario || scenario.version !== runRow.story_version) {
        return {
          found: false,
          forbidden: false,
          error: 'Scenario version mismatch. Please restart the story.',
        };
      }

      const { data: choiceRows, error: choiceErr } = await auth.supabase
        .from('simulation_choices')
        .select('step_id, choice_id, choice_order, created_at')
        .eq('run_id', runId)
        .order('choice_order', { ascending: true });

      if (choiceErr) {
        return { found: false, forbidden: false, error: choiceErr.message };
      }

      const replayed = replaySessionFromChoices({
        runId: runRow.id,
        scenario,
        choices: choiceRows ?? [],
        startedAt: runRow.started_at,
      });

      return {
        found: true,
        session: replayed,
        scenario,
        persistenceMode: 'supabase',
        status: runRow.status,
      };
    }
  }

  // 2. Fallback to ephemeral guest run store (only for guest sessions / local mode).
  const guestRun = getStoredRun(runId);
  if (!guestRun) {
    return { found: false, forbidden: false };
  }

  const scenario = resolveCanonicalScenario({
    storyId: guestRun.scenarioId,
    slug: guestRun.scenarioSlug,
  });
  if (!scenario || scenario.version !== guestRun.scenarioVersion) {
    return {
      found: false,
      forbidden: false,
      error: 'Scenario version mismatch. Please restart the story.',
    };
  }

  return {
    found: true,
    session: guestRun,
    scenario,
    persistenceMode: 'guest',
    status: guestRun.stage === 'COMPLETE' ? 'completed' : 'in_progress',
  };
}

export async function recordCompletedLearningProgress(
  supabase: SupabaseClient<Database>,
  userId: string,
  scenario: ScenarioDefinition,
  completedAtIso: string
): Promise<void> {
  const { data: existing } = await supabase
    .from('learning_progress')
    .select('id, completion_count, concepts_completed')
    .eq('user_id', userId)
    .eq('story_id', scenario.id)
    .maybeSingle();

  const mergedConcepts = mergeCompletedConcepts(
    existing?.concepts_completed,
    scenario.concepts
  );

  if (existing) {
    await supabase
      .from('learning_progress')
      .update({
        completion_count: existing.completion_count + 1,
        last_completed_at: completedAtIso,
        concepts_completed: mergedConcepts as unknown as Json,
      })
      .eq('id', existing.id)
      .eq('user_id', userId);
  } else {
    await supabase.from('learning_progress').insert({
      user_id: userId,
      story_id: scenario.id,
      completion_count: 1,
      last_completed_at: completedAtIso,
      concepts_completed: mergedConcepts as unknown as Json,
    });
  }
}

export async function importGuestRunsIntoAccount(params: {
  supabase: SupabaseClient<Database>;
  userId: string;
  runs: Array<{
    slug: string;
    storyVersion?: string;
    choiceIds: string[];
    completedAt?: string;
  }>;
}): Promise<{ importedCount: number; skippedCount: number; errors: string[] }> {
  const { supabase, userId, runs } = params;
  let importedCount = 0;
  let skippedCount = 0;
  const errors: string[] = [];

  for (const item of runs) {
    const scenario = resolveCanonicalScenario({ slug: item.slug });
    if (!scenario) {
      skippedCount += 1;
      errors.push(`Unknown story "${item.slug}" skipped.`);
      continue;
    }
    if (item.storyVersion && item.storyVersion !== scenario.version) {
      skippedCount += 1;
      errors.push(`Version mismatch for "${item.slug}" skipped.`);
      continue;
    }

    let replayedResult;
    try {
      replayedResult = simulateFullPath(
        scenario,
        item.choiceIds,
        crypto.randomUUID(),
        item.completedAt ?? new Date().toISOString()
      );
    } catch {
      skippedCount += 1;
      errors.push(`Invalid choice sequence for "${item.slug}" skipped.`);
      continue;
    }

    const completedAtIso = item.completedAt ?? replayedResult.calculatedAt;
    const runId = crypto.randomUUID();
    const initialSession = createSimulationSession(scenario, runId, completedAtIso);

    const { error: runErr } = await supabase.from('simulation_runs').insert({
      id: runId,
      user_id: userId, // strictly from verified session
      story_id: scenario.id,
      story_version: scenario.version,
      status: 'completed',
      current_step_id: null,
      initial_state: initialSession.state as unknown as Json,
      assumptions: scenario.assumptions as unknown as Json,
      started_at: completedAtIso,
      completed_at: completedAtIso,
    });

    if (runErr) {
      skippedCount += 1;
      errors.push(`Database could not store "${scenario.title}".`);
      continue;
    }

    const choiceInserts = replayedResult.choicesMade.map((record, idx) => ({
      run_id: runId,
      step_id: record.stepId,
      choice_id: record.choiceId,
      choice_order: idx + 1,
      resulting_snapshot: {
        state: record.stateAfter,
        monthEnd: record.monthEnd,
        eventsTriggered: record.eventsTriggered,
      } as unknown as Json,
      created_at: completedAtIso,
    }));

    const { error: choicesErr } = await supabase
      .from('simulation_choices')
      .insert(choiceInserts);

    if (choicesErr) {
      await supabase.from('simulation_runs').delete().eq('id', runId).eq('user_id', userId);
      skippedCount += 1;
      errors.push(`Database could not store choice history for "${scenario.title}".`);
      continue;
    }

    await recordCompletedLearningProgress(supabase, userId, scenario, completedAtIso);
    importedCount += 1;
  }

  return { importedCount, skippedCount, errors };
}

export interface AccountDashboardData {
  profile: { displayName: string | null; email: string | null };
  completedRuns: CompletedRunSummary[];
  learningProgress: Array<{
    storyId: string;
    completionCount: number;
    lastCompletedAt: string | null;
    conceptsCompleted: string[];
  }>;
  loadError?: string;
}

export async function fetchAccountDashboardData(
  supabase: SupabaseClient<Database>,
  user: User
): Promise<AccountDashboardData> {
  try {
    const [profileRes, runsRes, progressRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .maybeSingle(),
      supabase
        .from('simulation_runs')
        .select('id, story_id, story_version, status, started_at, completed_at')
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(20),
      supabase
        .from('learning_progress')
        .select('story_id, completion_count, last_completed_at, concepts_completed')
        .eq('user_id', user.id),
    ]);

    if (runsRes.error || progressRes.error) {
      return {
        profile: {
          displayName: profileRes.data?.display_name ?? null,
          email: user.email ?? null,
        },
        completedRuns: [],
        learningProgress: [],
        loadError: 'Unable to load saved cloud progress right now.',
      };
    }

    const completedRows = runsRes.data ?? [];
    const runIds = completedRows.map((row) => row.id);

    const choicesByRun = new Map<string, Array<{ step_id: string; choice_id: string; choice_order: number; created_at: string }>>();
    if (runIds.length > 0) {
      const { data: choiceRows } = await supabase
        .from('simulation_choices')
        .select('run_id, step_id, choice_id, choice_order, created_at')
        .in('run_id', runIds)
        .order('choice_order', { ascending: true });

      for (const row of choiceRows ?? []) {
        const list = choicesByRun.get(row.run_id) ?? [];
        list.push({
          step_id: row.step_id,
          choice_id: row.choice_id,
          choice_order: row.choice_order,
          created_at: row.created_at,
        });
        choicesByRun.set(row.run_id, list);
      }
    }

    const completedRuns: CompletedRunSummary[] = [];
    for (const row of completedRows) {
      const scenario = resolveCanonicalScenario({ storyId: row.story_id });
      if (!scenario || scenario.version !== row.story_version) continue;
      const runChoices = choicesByRun.get(row.id) ?? [];
      try {
        const replayed = replaySessionFromChoices({
          runId: row.id,
          scenario,
          choices: runChoices,
          startedAt: row.started_at,
        });
        const built = buildSimulationResult(scenario, replayed, row.completed_at ?? row.started_at);
        completedRuns.push({
          runId: row.id,
          slug: scenario.slug,
          title: scenario.title,
          completedAt: row.completed_at ?? row.started_at,
          availableCashPaise: built.finalState.availableCashPaise,
          savingsPaise: built.finalState.savingsPaise,
          emergencyFundPaise: built.finalState.emergencyFundPaise,
          outstandingDebtPaise: built.finalState.outstandingDebtPaise,
          selectedChoiceIds: built.selectedChoiceIds,
        });
      } catch {
        // Skip rows that cannot replay against current canonical version
      }
    }

    const learningProgress = (progressRes.data ?? []).map((row) => ({
      storyId: row.story_id,
      completionCount: row.completion_count,
      lastCompletedAt: row.last_completed_at,
      conceptsCompleted: Array.isArray(row.concepts_completed)
        ? row.concepts_completed.filter((c): c is string => typeof c === 'string')
        : [],
    }));

    return {
      profile: {
        displayName: profileRes.data?.display_name ?? null,
        email: user.email ?? null,
      },
      completedRuns,
      learningProgress,
    };
  } catch {
    return {
      profile: { displayName: null, email: user.email ?? null },
      completedRuns: [],
      learningProgress: [],
      loadError: 'Database connection unavailable right now.',
    };
  }
}
