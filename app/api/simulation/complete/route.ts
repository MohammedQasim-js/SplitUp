import { NextRequest, NextResponse } from 'next/server';
import { buildSimulationResult } from '@/lib/simulation';
import {
  getAuthContext,
  loadAuthorizedRun,
  recordCompletedLearningProgress,
} from '@/lib/supabase/repository';
import {
  completeSimulationSchema,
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

  const parsed = completeSimulationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Please supply a valid simulation runId.' },
      { status: 400 }
    );
  }

  const auth = await getAuthContext();
  const loaded = await loadAuthorizedRun(parsed.data.runId, auth);
  if (!loaded.found) {
    return NextResponse.json(
      { ok: false, error: loaded.error || 'Simulation run not found.' },
      { status: loaded.forbidden ? 403 : 404 }
    );
  }

  if (loaded.session.stage !== 'COMPLETE') {
    return NextResponse.json(
      { ok: false, error: 'Cannot complete a simulation before all decision steps are finished.' },
      { status: 409 }
    );
  }

  const completedAtIso = new Date().toISOString();
  const result = buildSimulationResult(loaded.scenario, loaded.session, completedAtIso);
  let persistenceMode = loaded.persistenceMode;
  let warning: string | null = null;

  if (loaded.persistenceMode === 'supabase' && auth.supabase && auth.user) {
    if (loaded.status !== 'completed') {
      const { error: updateErr } = await auth.supabase
        .from('simulation_runs')
        .update({
          status: 'completed',
          current_step_id: null,
          completed_at: completedAtIso,
        })
        .eq('id', loaded.session.runId)
        .eq('user_id', auth.user.id);

      if (updateErr) {
        persistenceMode = 'guest';
        warning = 'Run completed locally, but cloud completion status could not be updated.';
      } else {
        await recordCompletedLearningProgress(
          auth.supabase,
          auth.user.id,
          loaded.scenario,
          completedAtIso
        );
      }
    }
  }

  return NextResponse.json({
    ok: true,
    persistenceMode,
    warning,
    result,
  });
}
