import { assertEquals, assertRejects } from "@std/assert";
import { runInboundSync } from "./inbound.ts";
import { ReauthRequired, SyncTokenExpired } from "./provider.ts";
import { connectedState, fakeDb, fakeProvider, ok } from "../testing.ts";

const NOW = new Date("2027-03-01T12:00:00Z");
const busyEvent = { id: "e1", start: { dateTime: "2027-03-02T10:00:00Z" }, end: { dateTime: "2027-03-02T11:00:00Z" } };

Deno.test("inbound: incremental with stored token, applies plan with CAS prev token", async () => {
  const seen: Array<[string | null, unknown]> = [];
  const d = fakeDb({ calendar_state: () => ok(connectedState()), sync_apply_inbound: () => ok({ moved: 0 }) });
  const provider = fakeProvider({
    listChanges: (
      t,
      o,
    ) => (seen.push([t, o]),
      Promise.resolve({ events: [busyEvent, { id: "gone", status: "cancelled" }], nextSyncToken: "tok2" })),
  });
  const r = await runInboundSync({ db: d.db, provider: () => provider, now: () => NOW });
  assertEquals(seen, [["tok1", {}]]);
  assertEquals(d.named("sync_apply_inbound")[0].args, {
    p_calendar_id: "primary",
    p_reset: false,
    p_prev_token: "tok1",
    p_next_token: "tok2",
    p_busy: [{ event_id: "e1", start: "2027-03-02T10:00:00Z", end: "2027-03-02T11:00:00Z", all_day: false }],
    p_removed: ["gone"],
    p_moves: [],
  });
  assertEquals(r, { status: "synced", reset: false, result: { moved: 0 } });
});

Deno.test("inbound: 410 = full resync from now-1d with reset", async () => {
  const seen: Array<[string | null, unknown]> = [];
  const d = fakeDb({ calendar_state: () => ok(connectedState()), sync_apply_inbound: () => ok({}) });
  const provider = fakeProvider({
    listChanges: (t, o) => {
      seen.push([t, o]);
      return t ? Promise.reject(new SyncTokenExpired()) : Promise.resolve({ events: [], nextSyncToken: "fresh" });
    },
  });
  await runInboundSync({ db: d.db, provider: () => provider, now: () => NOW });
  assertEquals(seen, [["tok1", {}], [null, { timeMin: new Date("2027-02-28T12:00:00Z") }]]);
  const a = d.named("sync_apply_inbound")[0].args;
  assertEquals([a.p_reset, a.p_prev_token, a.p_next_token], [true, "tok1", "fresh"]);
});

Deno.test("inbound: no stored token = full sync with reset; full flag ignores token", async () => {
  for (const [state, full] of [[connectedState({ sync_token: null }), false], [connectedState(), true]] as const) {
    const seen: Array<string | null> = [];
    const d = fakeDb({ calendar_state: () => ok(state), sync_apply_inbound: () => ok({}) });
    const provider = fakeProvider({
      listChanges: (t) => (seen.push(t), Promise.resolve({ events: [], nextSyncToken: "n" })),
    });
    await runInboundSync({ db: d.db, provider: () => provider, now: () => NOW }, { full });
    assertEquals(seen, [null]);
    assertEquals(d.named("sync_apply_inbound")[0].args.p_reset, true);
  }
});

Deno.test("inbound: not connected = skipped, no Google call", async () => {
  const d = fakeDb({ calendar_state: () => ok(connectedState({ status: "reauth_required" })) });
  const r = await runInboundSync({ db: d.db, provider: () => fakeProvider({}), now: () => NOW });
  assertEquals(r, { status: "skipped" });
});

Deno.test("inbound: ReauthRequired propagates, nothing applied", async () => {
  const d = fakeDb({ calendar_state: () => ok(connectedState()) });
  const provider = fakeProvider({ listChanges: () => Promise.reject(new ReauthRequired()) });
  await assertRejects(() => runInboundSync({ db: d.db, provider: () => provider, now: () => NOW }), ReauthRequired);
  assertEquals(d.named("sync_apply_inbound").length, 0);
});
