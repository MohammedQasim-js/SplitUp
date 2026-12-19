import { z } from 'zod';

const optionalNonEmptyString = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_URL: optionalNonEmptyString,
  NEXT_PUBLIC_APP_URL: optionalNonEmptyString,
  GEMINI_API_KEY: optionalNonEmptyString,
  NEXT_PUBLIC_SUPABASE_URL: optionalNonEmptyString,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalNonEmptyString,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalNonEmptyString,
  SUPABASE_SERVICE_ROLE_KEY: optionalNonEmptyString,
  OPENROUTER_API_KEY: optionalNonEmptyString,
  OPENROUTER_MODEL: z
    .string()
    .trim()
    .transform((val) => (val.length > 0 ? val : 'google/gemma-4-26b-a4b-it:free'))
    .default('google/gemma-4-26b-a4b-it:free'),
  OPENROUTER_SITE_URL: optionalNonEmptyString,
  OPENROUTER_APP_NAME: z
    .string()
    .trim()
    .transform((val) => (val.length > 0 ? val : 'SplitUp'))
    .default('SplitUp'),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  return serverEnvSchema.parse(source);
}

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = parseServerEnv(process.env);
  }
  return cachedEnv;
}

export function getFeatureFlags(env: ServerEnv = getServerEnv()) {
  const supabaseKey =
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return {
    supabaseConfigured: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && supabaseKey),
    openRouterConfigured: Boolean(env.OPENROUTER_API_KEY),
  };
}
