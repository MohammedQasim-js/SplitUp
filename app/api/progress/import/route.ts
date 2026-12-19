import { NextRequest, NextResponse } from 'next/server';
import {
  getAuthContext,
  importGuestRunsIntoAccount,
} from '@/lib/supabase/repository';
import {
  importGuestProgressSchema,
  verifySameOrigin,
} from '@/lib/validation/supabase';

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }

  const auth = await getAuthContext();
  if (!auth.configured || !auth.supabase) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Cloud progress sync is unavailable because Supabase credentials are not configured.',
      },
      { status: 503 }
    );
  }

  if (!auth.user) {
    return NextResponse.json(
      { ok: false, error: 'Sign in first to save guest progress to your account.' },
      { status: 401 }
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

  // Strictly validate only scenario slugs + ordered choice IDs; server replays all math.
  const parsed = importGuestProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Invalid guest progress payload.' },
      { status: 400 }
    );
  }

  const outcome = await importGuestRunsIntoAccount({
    supabase: auth.supabase,
    userId: auth.user.id,
    runs: parsed.data.runs,
  });

  return NextResponse.json({
    ok: true,
    importedCount: outcome.importedCount,
    skippedCount: outcome.skippedCount,
    errors: outcome.errors,
  });
}
