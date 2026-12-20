import { assertEquals, assertThrows } from "@std/assert";
import { functionsBaseUrl, required, serviceKey } from "./env.ts";

const env = (o: Record<string, string>) => (k: string) => o[k];

Deno.test("serviceKey: SUPABASE_SECRET_KEYS.default wins, legacy fallback, else throws", () => {
  assertEquals(
    serviceKey(env({ SUPABASE_SECRET_KEYS: '{"default":"sb_secret_x"}', SUPABASE_SERVICE_ROLE_KEY: "old" })),
    "sb_secret_x",
  );
  assertEquals(serviceKey(env({ SUPABASE_SERVICE_ROLE_KEY: "old" })), "old");
  assertThrows(() => serviceKey(env({})));
});

Deno.test("required: throws naming the missing var", () => {
  assertThrows(() => required(env({}), "X"), Error, "X");
  assertEquals(required(env({ X: "1" }), "X"), "1");
});

Deno.test("functionsBaseUrl: PUBLIC_FUNCTIONS_URL override, else SUPABASE_URL/functions/v1", () => {
  assertEquals(functionsBaseUrl(env({ SUPABASE_URL: "https://p.supabase.co" })), "https://p.supabase.co/functions/v1");
  assertEquals(
    functionsBaseUrl(env({ SUPABASE_URL: "https://p.supabase.co", PUBLIC_FUNCTIONS_URL: "https://f.x/" })),
    "https://f.x",
  );
});
