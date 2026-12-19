import { z } from 'zod';

export const createRunSchema = z.object({
  slug: z.string().trim().min(1).max(120),
});

export const submitChoiceSchema = z.object({
  stepId: z.string().trim().min(1).max(120),
  choiceId: z.string().trim().min(1).max(120),
  idempotencyKey: z.string().trim().min(1).max(120).optional(),
});

export const comparePathsSchema = z.object({
  alternativeChoiceIds: z.array(z.string().trim().min(1).max(120)).min(1).max(12),
});

export const runIdParamSchema = z.string().uuid();
