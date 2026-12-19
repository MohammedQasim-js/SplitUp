import { NextRequest, NextResponse } from 'next/server';
import {
  getAuthContext,
  startSimulationWithPersistence,
} from '@/lib/supabase/repository';
import { resolveCanonicalScenario } from '@/lib/supabase/replay';
import {
  startSimulationSchema,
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

  // Strictly parse story identifier & version only; ignore any user_id or balance fields.
  const parsed = startSimulationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Please supply a valid storyId or slug.' },
      { status: 400 }
    );
  }

  const scenario = resolveCanonicalScenario({
    storyId: parsed.data.storyId,
    slug: parsed.data.slug,
  });
  if (!scenario) {
    return NextResponse.json(
      { ok: false, error: 'Story scenario not found.' },
      { status: 404 }
    );
  }

  if (parsed.data.storyVersion && parsed.data.storyVersion !== scenario.version) {
    return NextResponse.json(
      {
        ok: false,
        error: `Story version mismatch. Expected version ${scenario.version}.`,
      },
      { status: 409 }
    );
  }

  const auth = await getAuthContext();
  const { session, persistenceMode, warning } = await startSimulationWithPersistence(
    scenario,
    auth
  );

  return NextResponse.json(
    {
      ok: true,
      runId: session.runId,
      storyId: scenario.id,
      scenarioVersion: session.scenarioVersion,
      persistenceMode,
      warning: warning ?? null,
      session,
    },
    { status: 201 }
  );
}
