import { NextResponse } from 'next/server';
import { getFeatureFlags } from '@/lib/validation/env';

export async function GET() {
  const flags = getFeatureFlags();
  return NextResponse.json({
    ok: true,
    app: 'SplitUp',
    mode: 'simulator',
    features: flags,
  });
}
