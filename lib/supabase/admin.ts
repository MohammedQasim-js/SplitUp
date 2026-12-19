import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getPublicSupabaseConfig } from './config';
import type { Database } from './types';

/**
 * Privileged server-only Supabase client (service role).
 * NEVER import this module into client components or use it for normal user CRUD.
 * All normal simulation and progress operations run through createSupabaseServerClient()
 * under strict Row Level Security.
 */
export function createSupabaseAdminClient(): SupabaseClient<Database> | null {
  if (typeof window !== 'undefined') {
    throw new Error('Supabase admin client must never be invoked in the browser.');
  }

  const config = getPublicSupabaseConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config || !serviceRoleKey) {
    return null;
  }

  return createClient<Database>(config.url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
