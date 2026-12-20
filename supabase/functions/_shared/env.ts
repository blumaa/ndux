// Env access. Getter injected for tests; index.ts passes Deno.env.get.
export type GetEnv = (key: string) => string | undefined;

export function required(get: GetEnv, key: string): string {
  const v = get(key);
  if (!v) throw new Error(`missing env ${key}`);
  return v;
}

// New API keys: SUPABASE_SECRET_KEYS = JSON {name: key}. Legacy JWT key as fallback.
export function serviceKey(get: GetEnv): string {
  const keys = get("SUPABASE_SECRET_KEYS");
  if (keys) {
    const k = (JSON.parse(keys) as Record<string, string>).default;
    if (k) return k;
  }
  return required(get, "SUPABASE_SERVICE_ROLE_KEY");
}

export function functionsBaseUrl(get: GetEnv): string {
  const pub = get("PUBLIC_FUNCTIONS_URL");
  return pub ? pub.replace(/\/+$/, "") : `${required(get, "SUPABASE_URL")}/functions/v1`;
}
