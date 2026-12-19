import assert from 'node:assert/strict';
import test from 'node:test';
import { NextRequest } from 'next/server';
import {
  COACH_MAX_QUESTION_LENGTH,
  SUGGESTED_COACH_QUESTIONS,
  coachExplainRequestSchema,
  parseCoachJson,
} from '../lib/ai/coach-schema';
import {
  COACH_SYSTEM_PROMPT,
  buildCoachUserContext,
} from '../lib/ai/coach-prompt';
import { buildFallbackCoachExplanation } from '../lib/ai/coach-fallback';
import { createSlidingWindowRateLimiter } from '../lib/ai/coach-rate-limit';
import {
  DEFAULT_OPENROUTER_MODEL,
  OpenRouterCoachError,
  requestOpenRouterCoachExplanation,
} from '../lib/ai/openrouter';
import { SCENARIO_DEFINITIONS } from '../features/stories/data';
import { simulateFullPath } from '../lib/simulation';
import { POST as explainPost } from '../app/api/coach/explain/route';

const validExplanationJson = JSON.stringify({
  simple_explanation:
    'Your fictional timeline kept available cash positive while showing how timing shaped your emergency buffer.',
  key_learning_points: [
    'Separate cash, savings, and emergency reserves avoid double-counting.',
    'Small monthly choices compound across a three-month window.',
  ],
  trade_offs: [
    'Setting cash aside early lowers spending flexibility today.',
    'Holding extra cash helps handle surprise bills without shortfalls.',
  ],
  reflection_question: 'Which reserve felt most comforting during the surprise bill?',
});

function getSampleScenario(slug = 'the-4000-choice') {
  const scenario = SCENARIO_DEFINITIONS.find((item) => item.slug === slug);
  assert.ok(scenario, `Scenario ${slug} should exist`);
  return scenario;
}

function getFirstPathChoices(slug = 'the-4000-choice') {
  const scenario = getSampleScenario(slug);
  return scenario.steps.map((step) => step.choices[0].id);
}

test('coachExplainRequestSchema strips spoofed balances and user_id', () => {
  const parsed = coachExplainRequestSchema.safeParse({
    storyId: 'scn-01-4000-choice',
    slug: 'the-4000-choice',
    storyVersion: '2.0.0',
    choiceIds: ['c1', 'c2', 'c3'],
    question: 'Why did my savings decrease?',
    user_id: 'attacker-id',
    availableCashPaise: 999999999,
    interestAccumulatedPaise: 0,
  });

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal('user_id' in parsed.data, false);
    assert.equal('availableCashPaise' in parsed.data, false);
    assert.equal('interestAccumulatedPaise' in parsed.data, false);
    assert.equal(parsed.data.question, 'Why did my savings decrease?');
  }
});

test('coachExplainRequestSchema rejects overly long questions and sensitive inputs', () => {
  const longResult = coachExplainRequestSchema.safeParse({
    slug: 'the-4000-choice',
    storyVersion: '2.0.0',
    choiceIds: ['c1'],
    question: 'a'.repeat(COACH_MAX_QUESTION_LENGTH + 1),
  });
  assert.equal(longResult.success, false);

  const sensitiveSamples = [
    'Email me the summary at user@example.com',
    'My card number is 4111 1111 1111 1111',
    'Call me at 98765 43210 about my budget',
    'Should I enter my OTP or PIN here?',
    'Here is my key sk-or-v1-1234567890abcdef',
  ];

  for (const question of sensitiveSamples) {
    const res = coachExplainRequestSchema.safeParse({
      slug: 'the-4000-choice',
      storyVersion: '2.0.0',
      choiceIds: ['c1'],
      question,
    });
    assert.equal(res.success, false, `Expected rejection for: ${question}`);
  }
});

test('parseCoachJson handles raw JSON, fenced JSON, prose-wrapped JSON, empty, and malformed replies', () => {
  const direct = parseCoachJson(validExplanationJson);
  assert.equal(direct.ok, true);

  const fenced = parseCoachJson(`\`\`\`json\n${validExplanationJson}\n\`\`\``);
  assert.equal(fenced.ok, true);

  const wrapped = parseCoachJson(`Sure! Here is your JSON:\n${validExplanationJson}\nHope this helps.`);
  assert.equal(wrapped.ok, true);

  const empty = parseCoachJson('   ');
  assert.deepEqual(empty, { ok: false, reason: 'empty_response' });

  const malformed = parseCoachJson('{ not valid json');
  assert.deepEqual(malformed, { ok: false, reason: 'invalid_json' });

  const wrongShape = parseCoachJson(JSON.stringify({ simple_explanation: 'missing arrays' }));
  assert.deepEqual(wrongShape, { ok: false, reason: 'invalid_json' });
});

test('buildCoachUserContext includes authoritative outputs and excludes secrets', () => {
  const scenario = getSampleScenario('the-cost-of-waiting');
  const choiceIds = getFirstPathChoices('the-cost-of-waiting');
  const simResult = simulateFullPath(scenario, choiceIds, 'run-1', '2026-01-01T00:00:00.000Z');

  const raw = buildCoachUserContext({
    scenario,
    result: simResult,
    question: SUGGESTED_COACH_QUESTIONS[1],
  });
  const parsed = JSON.parse(raw);

  assert.equal(parsed.story.title, scenario.title);
  assert.equal(parsed.choicesMade.length, scenario.steps.length);
  assert.equal(parsed.learnerQuestion, SUGGESTED_COACH_QUESTIONS[1]);
  assert.ok(parsed.authoritativeFinalOutcome.availableCash.startsWith('₹'));
  assert.equal(raw.includes('OPENROUTER_API_KEY'), false);
  assert.equal(raw.includes('user_id'), false);
});

test('buildFallbackCoachExplanation answers all four suggested questions using simulation output', () => {
  const scenario = getSampleScenario('tomorrow-costs-more');
  const simResult = simulateFullPath(
    scenario,
    getFirstPathChoices('tomorrow-costs-more'),
    'run-fb',
    '2026-01-01T00:00:00.000Z'
  );

  for (const question of SUGGESTED_COACH_QUESTIONS) {
    const explanation = buildFallbackCoachExplanation(scenario, simResult, question);
    assert.ok(explanation.simple_explanation.length > 20);
    assert.ok(explanation.key_learning_points.length >= 1);
    assert.ok(explanation.trade_offs.length >= 1);
    assert.ok(explanation.reflection_question.length > 10);
  }
});

test('requestOpenRouterCoachExplanation sends expected request shape and validates response', async () => {
  let capturedUrl = '';
  let capturedHeaders: Record<string, string> = {};
  let capturedBody: Record<string, unknown> = {};

  const result = await requestOpenRouterCoachExplanation({
    systemPrompt: COACH_SYSTEM_PROMPT,
    userPrompt: '{"test":true}',
    config: {
      apiKey: 'test-secret-key',
      siteUrl: 'https://splitup.example',
      appName: 'SplitUp',
      fetchFn: async (input, init) => {
        capturedUrl = String(input);
        capturedHeaders = (init?.headers ?? {}) as Record<string, string>;
        capturedBody = JSON.parse(String(init?.body ?? '{}'));
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: validExplanationJson } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      },
    },
  });

  assert.equal(capturedUrl, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(capturedHeaders.Authorization, 'Bearer test-secret-key');
  assert.equal(capturedHeaders['HTTP-Referer'], 'https://splitup.example');
  assert.equal(capturedHeaders['X-OpenRouter-Title'], 'SplitUp');
  assert.equal(capturedBody.model, DEFAULT_OPENROUTER_MODEL);
  assert.equal(capturedBody.stream, false);
  assert.equal(capturedBody.temperature, 0.3);
  assert.equal(capturedBody.max_tokens, 600);
  assert.equal(result.model, DEFAULT_OPENROUTER_MODEL);
  assert.equal(result.attempts, 1);
  assert.equal(result.explanation.key_learning_points.length, 2);
});

test('requestOpenRouterCoachExplanation maps 400/401/402/403/404/429 without retrying or leaking upstream body', async () => {
  const nonRetryStatuses = [400, 401, 402, 403, 404, 429] as const;

  for (const status of nonRetryStatuses) {
    let calls = 0;
    await assert.rejects(
      () =>
        requestOpenRouterCoachExplanation({
          systemPrompt: 'sys',
          userPrompt: 'usr',
          config: {
            apiKey: 'secret-never-leak-me',
            retryDelayMs: 0,
            fetchFn: async () => {
              calls += 1;
              return new Response(
                JSON.stringify({ error: 'INTERNAL_SECRET_DIAGNOSTIC secret-never-leak-me' }),
                { status }
              );
            },
          },
        }),
      (err: unknown) => {
        assert.ok(err instanceof OpenRouterCoachError);
        assert.equal(err.status, status);
        assert.equal(err.message.includes('secret-never-leak-me'), false);
        assert.equal(err.message.includes('INTERNAL_SECRET_DIAGNOSTIC'), false);
        return true;
      }
    );
    assert.equal(calls, 1, `Status ${status} must not be retried`);
  }
});

test('requestOpenRouterCoachExplanation retries once on transient 502 and timeout, handles empty/invalid JSON', async () => {
  let calls = 0;
  const recovered = await requestOpenRouterCoachExplanation({
    systemPrompt: 'sys',
    userPrompt: 'usr',
    config: {
      apiKey: 'test-key',
      retryDelayMs: 0,
      fetchFn: async () => {
        calls += 1;
        if (calls === 1) {
          return new Response('bad gateway', { status: 502 });
        }
        return new Response(
          JSON.stringify({ choices: [{ message: { content: validExplanationJson } }] }),
          { status: 200 }
        );
      },
    },
  });
  assert.equal(calls, 2);
  assert.equal(recovered.attempts, 2);

  let timeoutCalls = 0;
  await assert.rejects(
    () =>
      requestOpenRouterCoachExplanation({
        systemPrompt: 'sys',
        userPrompt: 'usr',
        config: {
          apiKey: 'test-key',
          retryDelayMs: 0,
          fetchFn: async () => {
            timeoutCalls += 1;
            const abortErr = new Error('aborted');
            abortErr.name = 'AbortError';
            throw abortErr;
          },
        },
      }),
    (err: unknown) => {
      assert.ok(err instanceof OpenRouterCoachError);
      assert.equal(err.status, 502);
      assert.equal(err.reason, 'timeout');
      return true;
    }
  );
  assert.equal(timeoutCalls, 2);

  await assert.rejects(
    () =>
      requestOpenRouterCoachExplanation({
        systemPrompt: 'sys',
        userPrompt: 'usr',
        config: {
          apiKey: 'test-key',
          fetchFn: async () =>
            new Response(JSON.stringify({ choices: [{ message: { content: '' } }] }), {
              status: 200,
            }),
        },
      }),
    (err: unknown) => {
      assert.ok(err instanceof OpenRouterCoachError);
      assert.equal(err.reason, 'empty_response');
      return true;
    }
  );

  await assert.rejects(
    () =>
      requestOpenRouterCoachExplanation({
        systemPrompt: 'sys',
        userPrompt: 'usr',
        config: {
          apiKey: '',
        },
      }),
    (err: unknown) => {
      assert.ok(err instanceof OpenRouterCoachError);
      assert.equal(err.reason, 'not_configured');
      return true;
    }
  );
});

test('createSlidingWindowRateLimiter enforces per-key limits and recovers after window', () => {
  const limiter = createSlidingWindowRateLimiter({ maxRequests: 2, windowMs: 1000 });
  assert.equal(limiter.check('ip-1', 0).allowed, true);
  assert.equal(limiter.check('ip-1', 100).allowed, true);
  const blocked = limiter.check('ip-1', 200);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);

  assert.equal(limiter.check('ip-2', 200).allowed, true);
  assert.equal(limiter.check('ip-1', 1200).allowed, true);
});

test('POST /api/coach/explain handles cross-origin, unknown story, version mismatch, bad choices, and unconfigured fallback', async () => {
  const prevKey = process.env.OPENROUTER_API_KEY;
  delete process.env.OPENROUTER_API_KEY;

  try {
    const crossOriginReq = new NextRequest('http://localhost:3000/api/coach/explain', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Host: 'localhost:3000',
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({
        slug: 'the-4000-choice',
        storyVersion: '2.0.0',
        choiceIds: getFirstPathChoices(),
      }),
    });
    assert.equal((await explainPost(crossOriginReq)).status, 403);

    const unknownStoryReq = new NextRequest('http://localhost:3000/api/coach/explain', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Host: 'localhost:3000',
        Origin: 'http://localhost:3000',
        'x-forwarded-for': '10.0.0.10',
      },
      body: JSON.stringify({
        slug: 'does-not-exist',
        storyVersion: '2.0.0',
        choiceIds: ['a'],
      }),
    });
    assert.equal((await explainPost(unknownStoryReq)).status, 404);

    const versionMismatchReq = new NextRequest('http://localhost:3000/api/coach/explain', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Host: 'localhost:3000',
        Origin: 'http://localhost:3000',
        'x-forwarded-for': '10.0.0.11',
      },
      body: JSON.stringify({
        slug: 'the-4000-choice',
        storyVersion: '1.0.0',
        choiceIds: getFirstPathChoices(),
      }),
    });
    assert.equal((await explainPost(versionMismatchReq)).status, 409);

    const invalidChoicesReq = new NextRequest('http://localhost:3000/api/coach/explain', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Host: 'localhost:3000',
        Origin: 'http://localhost:3000',
        'x-forwarded-for': '10.0.0.12',
      },
      body: JSON.stringify({
        slug: 'the-4000-choice',
        storyVersion: '2.0.0',
        choiceIds: ['wrong-choice'],
      }),
    });
    assert.equal((await explainPost(invalidChoicesReq)).status, 400);

    const validFallbackReq = new NextRequest('http://localhost:3000/api/coach/explain', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Host: 'localhost:3000',
        Origin: 'http://localhost:3000',
        'x-forwarded-for': '10.0.0.13',
      },
      body: JSON.stringify({
        slug: 'the-4000-choice',
        storyVersion: '2.0.0',
        choiceIds: getFirstPathChoices(),
        question: 'Why did my savings decrease?',
      }),
    });
    const res = await explainPost(validFallbackReq);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.source, 'fallback');
    assert.equal(body.fallback, true);
    assert.equal(body.label, 'SIMULATION-BASED FALLBACK EXPLANATION.');
    assert.equal(body.reason, 'not_configured');
    assert.ok(body.explanation.simple_explanation.includes('₹'));
  } finally {
    if (prevKey !== undefined) {
      process.env.OPENROUTER_API_KEY = prevKey;
    } else {
      delete process.env.OPENROUTER_API_KEY;
    }
  }
});
