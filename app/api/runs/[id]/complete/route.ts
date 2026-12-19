import { NextResponse } from 'next/server';
import { getScenarioBySlug } from '@/features/stories/data';
import { buildSimulationResult } from '@/lib/simulation';
import { getStoredRun } from '@/lib/simulation/run-store';
import { runIdParamSchema } from '@/lib/validation/simulation';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!runIdParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { ok: false, error: 'Invalid simulation run ID.' },
      { status: 400 }
    );
  }

  const session = getStoredRun(id);
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Simulation run not found.' },
      { status: 404 }
    );
  }

  const scenario = getScenarioBySlug(session.scenarioSlug);
  if (!scenario) {
    return NextResponse.json(
      { ok: false, error: 'Scenario not found.' },
      { status: 404 }
    );
  }

  if (session.stage !== 'COMPLETE') {
    return NextResponse.json(
      { ok: false, error: 'Complete all story steps before finalizing the debrief.' },
      { status: 409 }
    );
  }

  return NextResponse.json({
    ok: true,
    result: buildSimulationResult(scenario, session),
  });
}
