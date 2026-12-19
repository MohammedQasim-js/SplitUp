import { NextRequest, NextResponse } from 'next/server';
import { getScenarioBySlug } from '@/features/stories/data';
import {
  SimulationValidationError,
  buildSimulationResult,
  compareSimulationOutcomes,
  simulateFullPath,
} from '@/lib/simulation';
import { getStoredRun } from '@/lib/simulation/run-store';
import {
  comparePathsSchema,
  runIdParamSchema,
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

  const baselineSession = getStoredRun(id);
  if (!baselineSession) {
    return NextResponse.json(
      { ok: false, error: 'Baseline simulation run not found.' },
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

  const parsed = comparePathsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Please provide a valid list of alternative choice IDs.' },
      { status: 400 }
    );
  }

  const scenario = getScenarioBySlug(baselineSession.scenarioSlug);
  if (!scenario) {
    return NextResponse.json(
      { ok: false, error: 'Scenario not found.' },
      { status: 404 }
    );
  }

  if (baselineSession.stage !== 'COMPLETE') {
    return NextResponse.json(
      { ok: false, error: 'Finish the current run before comparing paths.' },
      { status: 409 }
    );
  }

  try {
    const baselineResult = buildSimulationResult(scenario, baselineSession);
    const alternativeResult = simulateFullPath(
      scenario,
      parsed.data.alternativeChoiceIds,
      `cmp-${baselineSession.runId}`
    );
    const comparison = compareSimulationOutcomes(
      scenario,
      baselineResult,
      alternativeResult
    );

    return NextResponse.json({
      ok: true,
      comparison,
      alternativeResult,
    });
  } catch (error) {
    if (error instanceof SimulationValidationError) {
      return NextResponse.json(
        { ok: false, code: error.code, error: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { ok: false, error: 'Unable to compare decision paths.' },
      { status: 500 }
    );
  }
}
