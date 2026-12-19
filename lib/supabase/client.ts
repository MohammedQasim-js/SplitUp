'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getPublicSupabaseConfig } from './config';
import type { Database } from './types';

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Creates or returns a singleton browser Supabase client using the public anon key.
 * Returns null cleanly when Supabase credentials are not configured (guest mode).
 */
export function createSupabaseBrowserClient(): SupabaseClient<Database> | null {
  const config = getPublicSupabaseConfig();
  if (!config) {
    return null;
  }
  if (!browserClient) {
    browserClient = createBrowserClient<Database>(config.url, config.anonKey);
  }
  return browserClient;
}
