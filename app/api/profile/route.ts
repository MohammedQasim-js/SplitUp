import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/supabase/repository';
import { updateProfileSchema, verifySameOrigin } from '@/lib/validation/supabase';

export async function GET() {
  const auth = await getAuthContext();
  if (!auth.configured || !auth.supabase) {
    return NextResponse.json(
      { ok: false, error: 'Supabase Auth is not configured in this environment.' },
      { status: 503 }
    );
  }
  if (!auth.user) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const { data, error } = await auth.supabase
    .from('profiles')
    .select('id, display_name, created_at, updated_at')
    .eq('id', auth.user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { ok: false, error: 'Unable to load profile.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    profile: data ?? { id: auth.user.id, display_name: null },
  });
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }

  const auth = await getAuthContext();
  if (!auth.configured || !auth.supabase) {
    return NextResponse.json(
      { ok: false, error: 'Supabase Auth is not configured in this environment.' },
      { status: 503 }
    );
  }
  if (!auth.user) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required.' },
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

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Display name must be 80 characters or fewer.' },
      { status: 400 }
    );
  }

  const cleanedName = parsed.data.displayName
    ? parsed.data.displayName.trim() || null
    : null;

  const { data, error } = await auth.supabase
    .from('profiles')
    .upsert({ id: auth.user.id, display_name: cleanedName }, { onConflict: 'id' })
    .select('id, display_name, updated_at')
    .single();

  if (error) {
    return NextResponse.json(
      { ok: false, error: 'Unable to update profile.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, profile: data });
}
