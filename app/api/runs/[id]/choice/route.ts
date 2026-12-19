import { NextRequest, NextResponse } from 'next/server';
import { getScenarioBySlug } from '@/features/stories/data';
import {
  SimulationValidationError,
  applyChoiceAndAdvance,
  buildSimulationResult,
} from '@/lib/simulation';
import { getStoredRun, saveStoredRun } from '@/lib/simulation/run-store';
import {
  runIdParamSchema,
  submitChoiceSchema,
} from '@/lib/validation/simulation';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!runIdParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { ok: false, error: 'Invalid simulation run ID.' },
      { status: 400 }
    );
  }

  const existing = getStoredRun(id);
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: 'Simulation run not found or expired. Please restart the story.' },
      { status: 404 }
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

  // Strictly parse only allowed choice identifiers; ignore any client balances
  const parsed = submitChoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Please supply valid stepId and choiceId values.' },
      { status: 400 }
    );
  }

  const scenario = getScenarioBySlug(existing.scenarioSlug);
  if (!scenario || scenario.version !== existing.scenarioVersion) {
    return NextResponse.json(
      { ok: false, error: 'Scenario definition version mismatch. Please restart the story.' },
      { status: 409 }
    );
  }

  try {
    const nextSession = applyChoiceAndAdvance(
      scenario,
      existing,
      parsed.data.stepId,
      parsed.data.choiceId,
      parsed.data.idempotencyKey
    );
    saveStoredRun(nextSession);

    const isComplete = nextSession.stage === 'COMPLETE';
    return NextResponse.json({
      ok: true,
      session: nextSession,
      lastChoice: nextSession.choicesMade[nextSession.choicesMade.length - 1],
      nextStep: isComplete ? null : scenario.steps[nextSession.currentStepIndex],
      result: isComplete ? buildSimulationResult(scenario, nextSession) : null,
    });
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
      { ok: false, error: 'Unable to advance simulation.' },
      { status: 500 }
    );
  }
}
