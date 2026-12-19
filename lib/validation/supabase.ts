import { z } from 'zod';
import type { NextRequest } from 'next/server';

const identifierSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-zA-Z0-9._-]+$/, 'Identifier contains invalid characters.');

/**
 * Strictly validates simulation start payloads.
 * Client-supplied user_id or starting balances are ignored.
 */
export const startSimulationSchema = z.object({
  storyId: identifierSchema.optional(),
  slug: identifierSchema.optional(),
  storyVersion: z
    .string()
    .trim()
    .min(1)
    .max(32)
    .regex(/^[a-zA-Z0-9._-]+$/)
    .optional(),
}).refine((val) => Boolean(val.storyId || val.slug), {
  message: 'Please supply storyId or slug.',
});

/**
 * Strictly validates choice submissions.
 * Never accepts client-submitted balances, user_id, or status overrides.
 */
export const simulationChoiceBodySchema = z.object({
  runId: z.string().uuid(),
  stepId: identifierSchema,
  choiceId: identifierSchema,
  idempotencyKey: z.string().trim().min(1).max(160).optional(),
});

export const completeSimulationSchema = z.object({
  runId: z.string().uuid(),
});

export const importGuestRunItemSchema = z.object({
  slug: identifierSchema,
  storyVersion: z.string().trim().min(1).max(32).optional(),
  choiceIds: z.array(identifierSchema).min(1).max(12),
  completedAt: z.string().datetime({ offset: true }).optional(),
});

export const importGuestProgressSchema = z.object({
  runs: z.array(importGuestRunItemSchema).min(1).max(20),
});

export const authSignInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(160),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
});

export const authSignUpSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(160),
  password: z
    .string()
    .min(8, 'Use at least 8 characters for your password.')
    .max(128),
  displayName: z
    .string()
    .trim()
    .max(80, 'Display name must be 80 characters or fewer.')
    .optional(),
});

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(80, 'Display name must be 80 characters or fewer.')
    .nullable(),
});

/**
 * Rejects cross-origin state-changing requests on cookie-authenticated routes.
 */
export function verifySameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) {
    // Same-origin server calls or non-browser tests without Origin header
    return true;
  }

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim().toLowerCase();
  const host = req.headers.get('host')?.trim().toLowerCase();
  const expectedHost = forwardedHost || host;
  if (!expectedHost) {
    return false;
  }
  return originHost === expectedHost;
}

/**
 * Ensures post-auth redirect paths stay strictly relative to this app.
 */
export function sanitizeNextPath(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}
