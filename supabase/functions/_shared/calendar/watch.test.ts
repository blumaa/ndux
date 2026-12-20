import { assertEquals } from "@std/assert";
import { renewChannel } from "./watch.ts";
import { connectedState, fakeDb, fakeProvider, ok } from "../testing.ts";

const NOW = new Date("2027-03-01T00:00:00Z");
const ADDR = "https://p.supabase.co/functions/v1/calendar-webhook";
const ids = () => ({ newId: () => "ch-new", newToken: () => "tok-new" });

Deno.test("watch: expiring channel renewed, saved, old channel stopped", async () => {
  const stopped: unknown[] = [];
  const watched: unknown[] = [];
  const d = fakeDb({
    calendar_state: () => ok(connectedState({ channel_expires_at: "2027-03-02T00:00:00Z" })),
    calendar_save_channel: () => ok(),
  });
  const provider = fakeProvider({
    watch: (
      i,
    ) => (watched.push(i),
      Promise.resolve({ channelId: "ch-new", resourceId: "res-new", expiresAt: new Date("2027-03-08T00:00:00Z") })),
    stop: (c) => (stopped.push(c), Promise.resolve()),
  });
  const r = await renewChannel({ db: d.db, provider: () => provider, address: ADDR, now: () => NOW, ...ids() });
  assertEquals(watched, [{ channelId: "ch-new", token: "tok-new", address: ADDR }]);
  assertEquals(d.named("calendar_save_channel")[0].args, {
    p_channel_id: "ch-new",
    p_resource_id: "res-new",
    p_token: "tok-new",
    p_expires_at: "2027-03-08T00:00:00.000Z",
  });
  assertEquals(stopped, [{ channelId: "ch-old", resourceId: "res-old" }]);
  assertEquals(r, { status: "renewed", expiresAt: "2027-03-08T00:00:00.000Z" });
});

Deno.test("watch: channel valid > 2 days = skipped; force renews anyway", async () => {
  const state = connectedState({ channel_expires_at: "2027-03-05T00:00:00Z" });
  const d = fakeDb({ calendar_state: () => ok(state) });
  assertEquals(
    await renewChannel({ db: d.db, provider: () => fakeProvider({}), address: ADDR, now: () => NOW, ...ids() }),
    { status: "fresh" },
  );
  const d2 = fakeDb({ calendar_state: () => ok(state), calendar_save_channel: () => ok() });
  const provider = fakeProvider({
    watch: () => Promise.resolve({ channelId: "ch-new", resourceId: "r", expiresAt: null }),
    stop: () => Promise.resolve(),
  });
  const r = await renewChannel({
    db: d2.db,
    provider: () => provider,
    address: ADDR,
    now: () => NOW,
    force: true,
    ...ids(),
  });
  assertEquals(r.status, "renewed");
});

Deno.test("watch: old stop failure is logged, not fatal", async () => {
  const d = fakeDb({ calendar_state: () => ok(connectedState()), calendar_save_channel: () => ok() });
  const provider = fakeProvider({
    watch: () => Promise.resolve({ channelId: "ch-new", resourceId: "r", expiresAt: null }),
    stop: () => Promise.reject(new Error("nope")),
  });
  const r = await renewChannel({ db: d.db, provider: () => provider, address: ADDR, now: () => NOW, ...ids() });
  assertEquals(r.status, "renewed");
});

Deno.test("watch: no old channel = no stop; not connected = skipped", async () => {
  const d = fakeDb({
    calendar_state: () => ok(connectedState({ channel_id: null, channel_resource_id: null })),
    calendar_save_channel: () => ok(),
  });
  const provider = fakeProvider({
    watch: () => Promise.resolve({ channelId: "ch-new", resourceId: "r", expiresAt: null }),
  });
  assertEquals(
    (await renewChannel({ db: d.db, provider: () => provider, address: ADDR, now: () => NOW, ...ids() })).status,
    "renewed",
  );
  const d2 = fakeDb({ calendar_state: () => ok(connectedState({ status: "disconnected" })) });
  assertEquals(
    await renewChannel({ db: d2.db, provider: () => fakeProvider({}), address: ADDR, now: () => NOW, ...ids() }),
    { status: "skipped" },
  );
});
