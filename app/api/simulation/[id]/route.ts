import { NextRequest, NextResponse } from 'next/server';
import { buildSimulationResult } from '@/lib/simulation';
import { getAuthContext, loadAuthorizedRun } from '@/lib/supabase/repository';
import { runIdParamSchema } from '@/lib/validation/simulation';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!runIdParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { ok: false, error: 'Invalid simulation run ID.' },
      { status: 400 }
    );
  }

  const auth = await getAuthContext();
  const loaded = await loadAuthorizedRun(id, auth);
  if (!loaded.found) {
    return NextResponse.json(
      { ok: false, error: loaded.error || 'Simulation run not found.' },
      { status: loaded.forbidden ? 403 : 404 }
    );
  }

  const isComplete = loaded.session.stage === 'COMPLETE';
  return NextResponse.json({
    ok: true,
    runId: loaded.session.runId,
    status: loaded.status,
    persistenceMode: loaded.persistenceMode,
    session: loaded.session,
    result: isComplete ? buildSimulationResult(loaded.scenario, loaded.session) : null,
  });
}
