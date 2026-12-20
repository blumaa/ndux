import { assertEquals } from "@std/assert";
import { clientIp, corsHeadersFor, json, preflight } from "./http.ts";

const req = (headers: Record<string, string>, method = "POST") => new Request("https://x/fn", { method, headers });

Deno.test("cors: allowed origin echoed with Vary", () => {
  const h = corsHeadersFor(req({ origin: "https://b.com" }), "https://a.com, https://b.com");
  assertEquals(h["Access-Control-Allow-Origin"], "https://b.com");
  assertEquals(h["Vary"], "Origin");
});

Deno.test("cors: foreign origin gets no allow-origin", () => {
  const h = corsHeadersFor(req({ origin: "https://evil.com" }), "https://a.com");
  assertEquals(h["Access-Control-Allow-Origin"], undefined);
});

Deno.test("preflight: OPTIONS answered 204, others null", () => {
  assertEquals(preflight(req({ origin: "https://a.com" }, "OPTIONS"), "https://a.com")?.status, 204);
  assertEquals(preflight(req({}), "https://a.com"), null);
});

Deno.test("json: status + content-type + extra headers", async () => {
  const r = json({ a: 1 }, 418, { X: "y" });
  assertEquals(r.status, 418);
  assertEquals(r.headers.get("content-type"), "application/json");
  assertEquals(r.headers.get("x"), "y");
  assertEquals(await r.json(), { a: 1 });
});

Deno.test("clientIp: first x-forwarded-for hop, trimmed; fallback unknown", () => {
  assertEquals(clientIp(req({ "x-forwarded-for": " 1.2.3.4 , 10.0.0.1" })), "1.2.3.4");
  assertEquals(clientIp(req({})), "unknown");
});
