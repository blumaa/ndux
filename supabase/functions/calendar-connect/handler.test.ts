import { assertEquals } from "@std/assert";
import { createConnectHandler } from "./handler.ts";
import { verifyState } from "../_shared/calendar/oauth.ts";

const ORIGIN = "https://site.test";
const cfg = {
  clientId: "cid",
  clientSecret: "cs",
  redirectUri: "https://p.supabase.co/functions/v1/calendar-oauth-callback",
  stateSecret: "ss",
  siteOrigin: ORIGIN,
};
const NOW = 1_800_000_000;
const req = (auth?: string, method = "POST") =>
  new Request("https://fn/calendar-connect", {
    method,
    headers: { origin: ORIGIN, ...(auth ? { authorization: auth } : {}) },
  });

Deno.test("connect: admin gets consent URL with signed state", async () => {
  const seen: string[] = [];
  const h = createConnectHandler({ cfg, nowSec: () => NOW, isAdmin: (a) => (seen.push(a), Promise.resolve(true)) });
  const res = await h(req("Bearer jwt"));
  assertEquals(res.status, 200);
  assertEquals(res.headers.get("access-control-allow-origin"), ORIGIN);
  const url = new URL((await res.json()).url);
  assertEquals(url.origin + url.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assertEquals(url.searchParams.get("redirect_uri"), cfg.redirectUri);
  assertEquals(await verifyState("ss", url.searchParams.get("state")!, NOW + 60), true);
  assertEquals(seen, ["Bearer jwt"]);
});

Deno.test("connect: no auth 401, non-admin 403, GET 405, OPTIONS 204", async () => {
  const h = createConnectHandler({ cfg, nowSec: () => NOW, isAdmin: () => Promise.resolve(false) });
  assertEquals((await h(req())).status, 401);
  assertEquals((await h(req("Bearer jwt"))).status, 403);
  assertEquals((await h(req("Bearer jwt", "GET"))).status, 405);
  assertEquals((await h(req(undefined, "OPTIONS"))).status, 204);
});

Deno.test("connect: isAdmin error = 403 (fail closed)", async () => {
  const h = createConnectHandler({ cfg, nowSec: () => NOW, isAdmin: () => Promise.reject(new Error("jwt expired")) });
  assertEquals((await h(req("Bearer jwt"))).status, 403);
});
