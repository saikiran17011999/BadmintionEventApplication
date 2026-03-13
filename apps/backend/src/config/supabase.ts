/**
 * Supabase Client Configuration
 *
 * Provides both public and admin clients.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from './environment.js';

// Public client (uses anon key, respects RLS)
export const supabase: SupabaseClient = createClient(
  config.supabaseUrl,
  config.supabaseAnonKey
);

// Admin client (bypasses RLS, use carefully)
export const supabaseAdmin: SupabaseClient = createClient(
  config.supabaseUrl,
  config.supabaseServiceRoleKey
);

/**
 * Create a client with user's JWT for RLS
 */
export function createUserClient(accessToken: string): SupabaseClient {
  return createClient(config.supabaseUrl, config.supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}
