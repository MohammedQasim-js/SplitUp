import { z } from 'zod';

export const COACH_MAX_QUESTION_LENGTH = 400;

export const SUGGESTED_COACH_QUESTIONS = [
  'Why did my savings decrease?',
  'How did interest affect the outcome?',
  'What would have happened if I had paid earlier?',
  'How did inflation affect my future goal?',
] as const;

const identifierSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-zA-Z0-9._-]+$/, 'Identifier contains invalid characters.');

const SENSITIVE_INPUT_RULES: Array<{ pattern: RegExp; message: string }> = [
  {
    pattern: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
    message: 'Please leave out email addresses and personal contact details.',
  },
  {
    pattern: /\b(?:\d[ -]?){12,19}\b/,
    message: 'Please do not enter card, bank account, or ID numbers.',
  },
  {
    pattern: /(?:\+?\d{1,3}[-.\s])?(?:\d{5}[-.\s]\d{5}|\d{3}[-.\s]\d{3}[-.\s]\d{4}|\(\d{3,5}\)[-.\s]?\d{3,5}[-.\s]?\d{4}|\b\d{10}\b)/,
    message: 'Please leave out phone numbers from your question.',
  },
  {
    pattern: /\b(?:otp|pin|cvv|cvc|password|passcode|ifsc|aadhaar|pan\s*card|bank\s*account)\b/i,
    message: 'Please avoid mentioning passwords, OTPs, PINs, or private account details.',
  },
  {
    pattern: /\b(?:sk-[a-zA-Z0-9_-]{12,}|or-v1-[a-zA-Z0-9_-]{12,}|bearer\s+[a-zA-Z0-9._-]{16,})\b/i,
    message: 'Please do not share API keys or access tokens.',
  },
];

export function detectSensitiveInput(raw: string): string | null {
  for (const rule of SENSITIVE_INPUT_RULES) {
    if (rule.pattern.test(raw)) {
      return rule.message;
    }
  }
  return null;
}

function sanitizePlainText(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export const coachExplainRequestSchema = z
  .object({
    storyId: identifierSchema.optional(),
    slug: identifierSchema.optional(),
    storyVersion: z
      .string()
      .trim()
      .min(1, 'Story version is required.')
      .max(32)
      .regex(/^[a-zA-Z0-9._-]+$/, 'Story version contains invalid characters.'),
    choiceIds: z
      .array(identifierSchema)
      .min(1, 'At least one completed choice is required.')
      .max(12, 'Too many choices supplied.'),
    question: z
      .string()
      .optional()
      .transform((val) => (typeof val === 'string' ? sanitizePlainText(val) : undefined))
      .refine((val) => val === undefined || val.length <= COACH_MAX_QUESTION_LENGTH, {
        message: `Please keep your question to ${COACH_MAX_QUESTION_LENGTH} characters or fewer.`,
      })
      .superRefine((val, ctx) => {
        if (!val) return;
        const sensitiveWarning = detectSensitiveInput(val);
        if (sensitiveWarning) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: sensitiveWarning,
          });
        }
      }),
  })
  .refine((val) => Boolean(val.storyId || val.slug), {
    message: 'Please supply storyId or slug.',
  });

export type CoachExplainRequest = z.infer<typeof coachExplainRequestSchema>;

const boundedLineSchema = z
  .string()
  .transform(sanitizePlainText)
  .refine((val) => val.length > 0 && val.length <= 420, {
    message: 'List item must be between 1 and 420 characters.',
  });

export const coachResponseSchema = z.object({
  simple_explanation: z
    .string()
    .transform(sanitizePlainText)
    .refine((val) => val.length > 0 && val.length <= 1400, {
      message: 'Explanation must be between 1 and 1400 characters.',
    }),
  key_learning_points: z.array(boundedLineSchema).min(1).max(5),
  trade_offs: z.array(boundedLineSchema).min(1).max(5),
  reflection_question: z
    .string()
    .transform(sanitizePlainText)
    .refine((val) => val.length > 0 && val.length <= 420, {
      message: 'Reflection question must be between 1 and 420 characters.',
    }),
});

export type CoachExplanation = z.infer<typeof coachResponseSchema>;

export interface CoachApiPayload {
  ok: boolean;
  source: 'ai' | 'fallback';
  fallback: boolean;
  label: 'AI-GENERATED EDUCATIONAL EXPLANATION.' | 'SIMULATION-BASED FALLBACK EXPLANATION.';
  model: string | null;
  reason?:
    | 'not_configured'
    | 'empty_response'
    | 'invalid_json'
    | 'timeout'
    | 'upstream_error'
    | 'rate_limited';
  message?: string;
  explanation: CoachExplanation;
  caveat: string;
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }
  return trimmed;
}

function extractFirstJsonObject(raw: string): string | null {
  const start = raw.indexOf('{');
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < raw.length; i++) {
    const ch = raw[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return raw.slice(start, i + 1);
      }
    }
  }

  return null;
}

export type ParseCoachResult =
  | { ok: true; data: CoachExplanation }
  | { ok: false; reason: 'empty_response' | 'invalid_json' };

/**
 * Safely parses and validates model output as strict CoachExplanation JSON.
 * Handles markdown code fences and surrounding prose without executing code.
 */
export function parseCoachJson(rawContent: string | null | undefined): ParseCoachResult {
  if (typeof rawContent !== 'string' || rawContent.trim().length === 0) {
    return { ok: false, reason: 'empty_response' };
  }

  const unfenced = stripMarkdownFences(rawContent);
  const candidates = [unfenced];
  const extracted = extractFirstJsonObject(unfenced);
  if (extracted && extracted !== unfenced) {
    candidates.push(extracted);
  }

  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(candidate);
      const validated = coachResponseSchema.safeParse(parsed);
      if (validated.success) {
        return { ok: true, data: validated.data };
      }
    } catch {
      // Try next extracted candidate
    }
  }

  return { ok: false, reason: 'invalid_json' };
}
