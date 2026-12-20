// Only file importing supabase-js. Service-role client never leaves the server.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Db } from "./db.ts";
import { type GetEnv, required, serviceKey } from "./env.ts";

const opts = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

const asDb = (c: SupabaseClient): Db => ({
  async rpc<T>(fn: string, args: Record<string, unknown> = {}) {
    const { data, error } = await c.rpc(fn, args);
    return { data: data as T | null, error };
  },
});

export function serviceDb(get: GetEnv): Db {
  return asDb(createClient(required(get, "SUPABASE_URL"), serviceKey(get), opts));
}

function publishableKey(get: GetEnv): string {
  const keys = get("SUPABASE_PUBLISHABLE_KEYS");
  const k = keys ? (JSON.parse(keys) as Record<string, string>).default : undefined;
  return k ?? required(get, "SUPABASE_ANON_KEY");
}

// Caller-scoped client: RLS + auth.uid() apply. Used for is_admin.
export function userDb(get: GetEnv, authorization: string): Db {
  return asDb(createClient(required(get, "SUPABASE_URL"), publishableKey(get), {
    ...opts,
    global: { headers: { Authorization: authorization } },
  }));
}
