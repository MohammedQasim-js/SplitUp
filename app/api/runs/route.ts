import { NextRequest, NextResponse } from 'next/server';
import { getScenarioBySlug } from '@/features/stories/data';
import { createStoredRun } from '@/lib/simulation/run-store';
import { createRunSchema } from '@/lib/validation/simulation';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = createRunSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Please supply a valid story slug.' },
      { status: 400 }
    );
  }

  const scenario = getScenarioBySlug(parsed.data.slug);
  if (!scenario) {
    return NextResponse.json(
      { ok: false, error: 'Story scenario not found.' },
      { status: 404 }
    );
  }

  const session = createStoredRun(scenario);
  return NextResponse.json(
    {
      ok: true,
      runId: session.runId,
      scenarioVersion: session.scenarioVersion,
      session,
    },
    { status: 201 }
  );
}
