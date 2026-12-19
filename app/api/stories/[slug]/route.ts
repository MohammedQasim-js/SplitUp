import { NextResponse } from 'next/server';
import { getScenarioBySlug } from '@/features/stories/data';
import { buildInitialFinancialState } from '@/lib/simulation';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const scenario = getScenarioBySlug(slug);

  if (!scenario) {
    return NextResponse.json(
      { ok: false, error: 'Scenario not found.' },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    story: scenario,
    initialState: buildInitialFinancialState(scenario),
  });
}
