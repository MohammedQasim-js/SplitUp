import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getPublicSupabaseConfig } from './config';
import type { Database } from './types';

/**
 * Refreshes Supabase auth cookies without blocking guest visitors.
 * Gracefully passes requests straight through when Supabase is unconfigured.
 */
export async function updateSupabaseSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const config = getPublicSupabaseConfig();
  if (!config) {
    return response;
  }

  const supabase = createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  try {
    // Triggers cookie refresh on expired access tokens when refresh token is valid.
    await supabase.auth.getUser();
  } catch {
    // Never break guest navigation if Supabase is temporarily unreachable.
  }

  return response;
}
