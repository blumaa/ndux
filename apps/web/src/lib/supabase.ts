import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

// Admin only. Public pages use lib/rest (plain fetch): keeps supabase-js out of the public bundle.
let client: SupabaseClient | undefined;

export function getSupabase(): SupabaseClient {
  client ??= createClient(env.supabaseUrl, env.supabaseKey);
  return client;
}
