import { assert, assertEquals, assertRejects } from "@std/assert";
import { consentUrl, createTokenGetter, exchangeCode, SCOPES, signState, verifyState } from "./oauth.ts";
import { ReauthRequired } from "./provider.ts";
import { on, scriptedFetch } from "../testing.ts";

const cfg = {
  clientId: "cid.apps.googleusercontent.com",
  clientSecret: "csecret",
  redirectUri: "https://ref.test/functions/v1/calendar-oauth-callback",
};

Deno.test("consent url: offline + consent + state + narrow scope", () => {
  const u = new URL(consentUrl(cfg, "st"));
  assertEquals(u.origin + u.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  const q = u.searchParams;
  assertEquals(q.get("client_id"), cfg.clientId);
  assertEquals(q.get("redirect_uri"), cfg.redirectUri);
  assertEquals(q.get("response_type"), "code");
  assertEquals(q.get("access_type"), "offline");
  assertEquals(q.get("prompt"), "consent");
  assertEquals(q.get("state"), "st");
  assertEquals(q.get("scope"), SCOPES.join(" "));
  assertEquals(SCOPES, ["https://www.googleapis.com/auth/calendar.events.owned"]);
});

Deno.test("exchangeCode posts form to token endpoint; returns refresh token", async () => {
  const f = scriptedFetch([on("POST", "https://oauth2.googleapis.com/token", {
    json: { access_token: "at", expires_in: 3599, refresh_token: "rt", scope: SCOPES[0], token_type: "Bearer" },
  })]);
  const r = await exchangeCode(cfg, "code-1", f.fetch);
  assertEquals(r, { accessToken: "at", refreshToken: "rt", expiresIn: 3599, scope: SCOPES[0] });
  const form = new URLSearchParams(f.calls[0].body);
  assertEquals(Object.fromEntries(form), {
    code: "code-1",
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    redirect_uri: cfg.redirectUri,
    grant_type: "authorization_code",
  });
  assertEquals(f.calls[0].headers.get("content-type"), "application/x-www-form-urlencoded");
});

Deno.test("exchangeCode: error response throws", async () => {
  const f = scriptedFetch([on("POST", "/token", { status: 400, json: { error: "invalid_grant" } })]);
  await assertRejects(() => exchangeCode(cfg, "bad", f.fetch));
});

Deno.test("token getter refreshes once, caches until near expiry", async () => {
  let now = 1_000_000;
  const f = scriptedFetch([
    on("POST", "/token", { json: { access_token: "a1", expires_in: 3600, token_type: "Bearer" } }),
    on("POST", "/token", { json: { access_token: "a2", expires_in: 3600, token_type: "Bearer" } }),
  ]);
  const get = createTokenGetter({
    ...cfg,
    fetch: f.fetch,
    now: () => now,
    loadRefreshToken: () => Promise.resolve("rt"),
    onInvalidGrant: () => Promise.resolve(),
  });
  assertEquals(await get(), "a1");
  assertEquals(await get(), "a1");
  assertEquals(f.calls.length, 1);
  assertEquals(Object.fromEntries(new URLSearchParams(f.calls[0].body)), {
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    refresh_token: "rt",
    grant_type: "refresh_token",
  });
  now += 3600_000 - 30_000; // inside 60 s skew window
  assertEquals(await get(), "a2");
});

Deno.test("token getter: invalid_grant -> onInvalidGrant + ReauthRequired", async () => {
  let flagged = 0;
  const f = scriptedFetch([
    on("POST", "/token", {
      status: 400,
      json: { error: "invalid_grant", error_description: "Token has been expired or revoked." },
    }),
  ]);
  const get = createTokenGetter({
    ...cfg,
    fetch: f.fetch,
    now: () => 0,
    loadRefreshToken: () => Promise.resolve("rt"),
    onInvalidGrant: () => {
      flagged++;
      return Promise.resolve();
    },
  });
  await assertRejects(get, ReauthRequired);
  assertEquals(flagged, 1);
});

Deno.test("token getter: missing refresh token -> ReauthRequired, no fetch", async () => {
  const f = scriptedFetch([]);
  const get = createTokenGetter({
    ...cfg,
    fetch: f.fetch,
    now: () => 0,
    loadRefreshToken: () => Promise.resolve(null),
    onInvalidGrant: () => Promise.resolve(),
  });
  await assertRejects(get, ReauthRequired);
  assertEquals(f.calls.length, 0);
});

Deno.test("token getter: 5xx is transient, not reauth", async () => {
  let flagged = 0;
  const f = scriptedFetch([on("POST", "/token", { status: 503, text: "unavailable" })]);
  const get = createTokenGetter({
    ...cfg,
    fetch: f.fetch,
    now: () => 0,
    loadRefreshToken: () => Promise.resolve("rt"),
    onInvalidGrant: () => {
      flagged++;
      return Promise.resolve();
    },
  });
  const e = await assertRejects(get);
  assert(!(e instanceof ReauthRequired));
  assertEquals(flagged, 0);
});

Deno.test("state: signed, verifies, expires, rejects tamper + wrong secret", async () => {
  const s = await signState("k1", 1_000, 600);
  assert(await verifyState("k1", s, 1_500));
  assertEquals(await verifyState("k1", s, 1_000 + 601), false);
  assertEquals(await verifyState("k2", s, 1_500), false);
  const [p, sig] = s.split(".");
  assertEquals(await verifyState("k1", `${p}x.${sig}`, 1_500), false);
  assertEquals(await verifyState("k1", "garbage", 1_500), false);
  assertEquals(await verifyState("k1", "", 1_500), false);
  assert(s !== await signState("k1", 1_000, 600), "nonce makes each state unique");
});
