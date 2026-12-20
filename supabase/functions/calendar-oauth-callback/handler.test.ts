import { assertEquals } from "@std/assert";
import { type CallbackDeps, createCallbackHandler } from "./handler.ts";
import { signState } from "../_shared/calendar/oauth.ts";
import { connectedState, fakeDb, fakeProvider, ok, on, scriptedFetch } from "../_shared/testing.ts";
import type { CalendarProvider } from "../_shared/calendar/provider.ts";

const NOW = 1_800_000_000;
const SITE = "https://site.test";
const cfg = {
  clientId: "cid",
  clientSecret: "cs",
  redirectUri: "https://p/functions/v1/calendar-oauth-callback",
  stateSecret: "ss",
  siteOrigin: `${SITE}, https://www.site.test`,
};
const TOKEN = "oauth2.googleapis.com/token";
const tokenOk = (refresh: string | null = "rt") =>
  on("POST", TOKEN, {
    json: {
      access_token: "at",
      expires_in: 3599,
      ...(refresh ? { refresh_token: refresh } : {}),
      scope: "s",
      token_type: "Bearer",
    },
  });

function deps(over: Partial<CallbackDeps> = {}, fetchRoutes = [tokenOk()]) {
  const order: string[] = [];
  const d = fakeDb({
    calendar_store_refresh_token: () => (order.push("store"), ok()),
    calendar_connect: () => (order.push("connect"), ok()),
    calendar_state: () => ok(connectedState({ sync_token: null })),
    calendar_save_channel: () => (order.push("save_channel"), ok()),
    sync_apply_inbound: () => (order.push("apply"), ok({})),
  });
  const tokens: string[] = [];
  const provider: CalendarProvider = fakeProvider({
    watch: () => (order.push("watch"), Promise.resolve({ channelId: "ch-new", resourceId: "r", expiresAt: null })),
    stop: () => (order.push("stop_old"), Promise.resolve()),
    listChanges: (t) => (order.push(`list:${t}`), Promise.resolve({ events: [], nextSyncToken: "n1" })),
  });
  const f = scriptedFetch(fetchRoutes);
  const full: CallbackDeps = {
    db: d.db,
    fetch: f.fetch,
    cfg,
    nowSec: () => NOW,
    now: () => new Date(NOW * 1000),
    providerWithToken: (_cal, at) => (tokens.push(at), provider),
    webhookAddress: "https://p/functions/v1/calendar-webhook",
    newId: () => "ch-new",
    newToken: () => "wt",
    ...over,
  };
  return { d, f, order, tokens, h: createCallbackHandler(full) };
}
const cb = (q: Record<string, string>) => new Request(`https://fn/calendar-oauth-callback?${new URLSearchParams(q)}`);
const loc = (r: Response) => new URL(r.headers.get("location")!);

Deno.test("callback: success stores token in vault, connects, watches, full sync, redirects", async () => {
  const s = deps();
  const res = await s.h(cb({ code: "c1", state: await signState("ss", NOW, 600) }));
  assertEquals(res.status, 302);
  assertEquals(loc(res).href, `${SITE}/admin/booking-settings?calendar=connected`);
  assertEquals(s.d.named("calendar_store_refresh_token")[0].args, { p_token: "rt" });
  assertEquals(s.d.named("calendar_connect")[0].args, { p_calendar_id: "primary" });
  assertEquals(s.order, ["store", "connect", "watch", "save_channel", "stop_old", "list:null", "apply"]);
  assertEquals(new Set(s.tokens), new Set(["at"]));
  assertEquals(s.d.named("sync_apply_inbound")[0].args.p_reset, true);
});

Deno.test("callback: user denied consent = error redirect, no token call", async () => {
  const s = deps({}, []);
  const res = await s.h(cb({ error: "access_denied", state: await signState("ss", NOW, 600) }));
  assertEquals(loc(res).searchParams.get("calendar"), "error");
  assertEquals(loc(res).searchParams.get("reason"), "access_denied");
  assertEquals(s.f.calls.length, 0);
});

Deno.test("callback: bad/expired state = invalid_state, no exchange", async () => {
  const s = deps({}, []);
  for (const state of ["forged.sig", await signState("ss", NOW - 1000, 600), await signState("other", NOW, 600)]) {
    const res = await s.h(cb({ code: "c", state }));
    assertEquals(loc(res).searchParams.get("reason"), "invalid_state");
  }
  assertEquals(s.f.calls.length, 0);
});

Deno.test("callback: no refresh_token returned = no_refresh_token, nothing stored", async () => {
  const s = deps({}, [tokenOk(null)]);
  const res = await s.h(cb({ code: "c", state: await signState("ss", NOW, 600) }));
  assertEquals(loc(res).searchParams.get("reason"), "no_refresh_token");
  assertEquals(s.d.calls.length, 0);
});

Deno.test("callback: token endpoint failure = server_error redirect", async () => {
  const s = deps({}, [on("POST", TOKEN, { status: 400, json: { error: "invalid_grant" } })]);
  const res = await s.h(cb({ code: "c", state: await signState("ss", NOW, 600) }));
  assertEquals(loc(res).searchParams.get("reason"), "server_error");
});
