import { NextRequest, NextResponse } from 'next/server';
import {
  SimulationValidationError,
  applyChoiceAndAdvance,
  buildSimulationResult,
} from '@/lib/simulation';
import { saveStoredRun } from '@/lib/simulation/run-store';
import { getAuthContext, loadAuthorizedRun } from '@/lib/supabase/repository';
import type { Json } from '@/lib/supabase/types';
import {
  simulationChoiceBodySchema,
  verifySameOrigin,
} from '@/lib/validation/supabase';

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  // Strictly strip anything except runId, stepId, choiceId, idempotencyKey.
  // Browser-submitted balances or user_id values are never accepted.
  const parsed = simulationChoiceBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Please supply valid runId, stepId, and choiceId values.' },
      { status: 400 }
    );
  }

  const auth = await getAuthContext();
  const loaded = await loadAuthorizedRun(parsed.data.runId, auth);
  if (!loaded.found) {
    return NextResponse.json(
      {
        ok: false,
        error:
          loaded.error ||
          'Simulation run not found or expired. Please restart the story.',
      },
      { status: loaded.forbidden ? 403 : 404 }
    );
  }

  let nextSession;
  try {
    nextSession = applyChoiceAndAdvance(
      loaded.scenario,
      loaded.session,
      parsed.data.stepId,
      parsed.data.choiceId,
      parsed.data.idempotencyKey
    );
  } catch (error) {
    if (error instanceof SimulationValidationError) {
      const status =
        error.code === 'DUPLICATE_CHOICE' || error.code === 'SCENARIO_COMPLETE'
          ? 409
          : 400;
      return NextResponse.json(
        { ok: false, code: error.code, error: error.message },
        { status }
      );
    }
    return NextResponse.json(
      { ok: false, error: 'Unable to recalculate choice.' },
      { status: 500 }
    );
  }

  const lastChoice = nextSession.choicesMade[nextSession.choicesMade.length - 1];
  const isComplete = nextSession.stage === 'COMPLETE';
  const nextStepId = isComplete
    ? null
    : loaded.scenario.steps[nextSession.currentStepIndex]?.id ?? null;

  let persistenceMode = loaded.persistenceMode;
  let warning: string | null = null;

  if (loaded.persistenceMode === 'supabase' && auth.supabase && auth.user) {
    const choiceOrder = nextSession.choicesMade.length;
    const { error: insertErr } = await auth.supabase
      .from('simulation_choices')
      .insert({
        run_id: nextSession.runId,
        step_id: lastChoice.stepId,
        choice_id: lastChoice.choiceId,
        choice_order: choiceOrder,
        resulting_snapshot: {
          state: lastChoice.stateAfter,
          monthEnd: lastChoice.monthEnd,
          eventsTriggered: lastChoice.eventsTriggered,
        } as unknown as Json,
      });

    if (insertErr) {
      if (insertErr.code === '23505') {
        return NextResponse.json(
          {
            ok: false,
            code: 'DUPLICATE_CHOICE',
            error: 'This decision has already been recorded for this run.',
          },
          { status: 409 }
        );
      }
      persistenceMode = 'guest';
      warning = 'Cloud save could not record this choice; continuing locally in this session.';
    } else {
      await auth.supabase
        .from('simulation_runs')
        .update({ current_step_id: nextStepId })
        .eq('id', nextSession.runId)
        .eq('user_id', auth.user.id);
    }
  }

  saveStoredRun(nextSession);

  return NextResponse.json({
    ok: true,
    persistenceMode,
    warning,
    session: nextSession,
    lastChoice,
    nextStep: isComplete ? null : loaded.scenario.steps[nextSession.currentStepIndex],
    result: isComplete ? buildSimulationResult(loaded.scenario, nextSession) : null,
  });
}
