import { NextRequest, NextResponse } from 'next/server';
import {
  COACH_SYSTEM_PROMPT,
  buildCoachUserContext,
} from '@/lib/ai/coach-prompt';
import { buildFallbackCoachExplanation } from '@/lib/ai/coach-fallback';
import { createSlidingWindowRateLimiter } from '@/lib/ai/coach-rate-limit';
import {
  coachExplainRequestSchema,
  type CoachApiPayload,
} from '@/lib/ai/coach-schema';
import {
  OpenRouterCoachError,
  requestOpenRouterCoachExplanation,
} from '@/lib/ai/openrouter';
import { SimulationValidationError, simulateFullPath } from '@/lib/simulation';
import { resolveCanonicalScenario } from '@/lib/supabase/replay';
import { parseServerEnv } from '@/lib/validation/env';
import { verifySameOrigin } from '@/lib/validation/supabase';

const COACH_CAVEAT =
  'SIMULATION — FICTIONAL EXAMPLES — NO REAL MONEY. Educational explanation only, not financial advice.';

const rateLimiter = createSlidingWindowRateLimiter({
  maxRequests: 8,
  windowMs: 60_000,
});

function getClientKey(req: NextRequest): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp.slice(0, 64);
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'local-client';
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin requests are not allowed.' },
      { status: 403 }
    );
  }

  const limit = rateLimiter.check(getClientKey(req));
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Please wait ${limit.retryAfterSeconds}s before asking the coach again.`,
        reason: 'rate_limited',
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(limit.retryAfterSeconds),
        },
      }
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

  const parsedRequest = coachExplainRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    const firstIssue = parsedRequest.error.issues[0]?.message;
    return NextResponse.json(
      { ok: false, error: firstIssue || 'Invalid explanation request.' },
      { status: 400 }
    );
  }

  const { storyId, slug, storyVersion, choiceIds, question } = parsedRequest.data;
  const scenario = resolveCanonicalScenario({ storyId, slug });
  if (!scenario) {
    return NextResponse.json(
      { ok: false, error: 'Scenario not found.' },
      { status: 404 }
    );
  }

  if (scenario.version !== storyVersion) {
    return NextResponse.json(
      {
        ok: false,
        error: 'This simulation run uses an older story version. Please replay the story first.',
      },
      { status: 409 }
    );
  }

  let authoritativeResult;
  try {
    authoritativeResult = simulateFullPath(
      scenario,
      choiceIds,
      `coach-${scenario.slug}`,
      new Date().toISOString()
    );
  } catch (err) {
    if (err instanceof SimulationValidationError) {
      return NextResponse.json(
        { ok: false, error: err.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { ok: false, error: 'Unable to verify simulation path.' },
      { status: 400 }
    );
  }

  const fallbackExplanation = buildFallbackCoachExplanation(
    scenario,
    authoritativeResult,
    question
  );

  const env = parseServerEnv(process.env);
  if (!env.OPENROUTER_API_KEY) {
    const payload: CoachApiPayload = {
      ok: true,
      source: 'fallback',
      fallback: true,
      label: 'SIMULATION-BASED FALLBACK EXPLANATION.',
      model: null,
      reason: 'not_configured',
      message:
        'Live AI explanations are not configured on this server yet. Showing a deterministic explanation built directly from your simulation results.',
      explanation: fallbackExplanation,
      caveat: COACH_CAVEAT,
    };
    return NextResponse.json(payload, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const userPrompt = buildCoachUserContext({
    scenario,
    result: authoritativeResult,
    question,
  });

  try {
    const aiResult = await requestOpenRouterCoachExplanation({
      systemPrompt: COACH_SYSTEM_PROMPT,
      userPrompt,
      config: {
        apiKey: env.OPENROUTER_API_KEY,
        model: env.OPENROUTER_MODEL,
        siteUrl: env.OPENROUTER_SITE_URL ?? env.NEXT_PUBLIC_APP_URL ?? env.APP_URL,
        appName: env.OPENROUTER_APP_NAME,
      },
    });

    const payload: CoachApiPayload = {
      ok: true,
      source: 'ai',
      fallback: false,
      label: 'AI-GENERATED EDUCATIONAL EXPLANATION.',
      model: aiResult.model,
      explanation: aiResult.explanation,
      caveat: COACH_CAVEAT,
    };
    return NextResponse.json(payload, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    if (err instanceof OpenRouterCoachError) {
      const payload: CoachApiPayload = {
        ok: false,
        source: 'fallback',
        fallback: true,
        label: 'SIMULATION-BASED FALLBACK EXPLANATION.',
        model: null,
        reason: err.reason,
        message: err.message,
        explanation: fallbackExplanation,
        caveat: COACH_CAVEAT,
      };
      return NextResponse.json(payload, {
        status: err.status,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const payload: CoachApiPayload = {
      ok: false,
      source: 'fallback',
      fallback: true,
      label: 'SIMULATION-BASED FALLBACK EXPLANATION.',
      model: null,
      reason: 'upstream_error',
      message: 'The AI Learning Coach is temporarily unavailable. Showing a simulation-based explanation instead.',
      explanation: fallbackExplanation,
      caveat: COACH_CAVEAT,
    };
    return NextResponse.json(payload, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
