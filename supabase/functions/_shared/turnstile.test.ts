import { assertEquals } from "@std/assert";
import { verifyTurnstile } from "./turnstile.ts";
import { on, scriptedFetch } from "./testing.ts";

const URL_PART = "challenges.cloudflare.com/turnstile/v0/siteverify";

Deno.test("turnstile: posts secret/response/remoteip form, true on success", async () => {
  const f = scriptedFetch([on("POST", URL_PART, { json: { success: true } })]);
  assertEquals(await verifyTurnstile({ secret: "s", token: "t", ip: "1.2.3.4", fetch: f.fetch }), true);
  const form = new URLSearchParams(f.calls[0].body);
  assertEquals([form.get("secret"), form.get("response"), form.get("remoteip")], ["s", "t", "1.2.3.4"]);
});

Deno.test("turnstile: false on success=false", async () => {
  const f = scriptedFetch([
    on("POST", URL_PART, { json: { success: false, "error-codes": ["timeout-or-duplicate"] } }),
  ]);
  assertEquals(await verifyTurnstile({ secret: "s", token: "t", ip: "unknown", fetch: f.fetch }), false);
  assertEquals(new URLSearchParams(f.calls[0].body).has("remoteip"), false);
});

Deno.test("turnstile: empty or oversize token rejected without network", async () => {
  const f = scriptedFetch([]);
  assertEquals(await verifyTurnstile({ secret: "s", token: "", ip: "x", fetch: f.fetch }), false);
  assertEquals(await verifyTurnstile({ secret: "s", token: "a".repeat(2049), ip: "x", fetch: f.fetch }), false);
  assertEquals(f.calls.length, 0);
});

Deno.test("turnstile: network/5xx = false (fail closed)", async () => {
  const f = scriptedFetch([on("POST", URL_PART, { status: 500, text: "boom" })]);
  assertEquals(await verifyTurnstile({ secret: "s", token: "t", ip: "x", fetch: f.fetch }), false);
});
