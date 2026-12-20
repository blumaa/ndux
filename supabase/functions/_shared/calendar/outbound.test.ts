import { assertEquals } from "@std/assert";
import { drainOutbox } from "./outbound.ts";
import { CalendarApiError, ReauthRequired, type UpsertEventInput } from "./provider.ts";
import { connectedState, fakeDb, fakeProvider, ok } from "../testing.ts";

const B = "00000000-0000-4000-8000-0000000000b5";
const row = (over: Record<string, unknown> = {}) => ({
  booking_id: B,
  max_outbox_id: 7,
  status: "confirmed",
  start_at: "2027-03-07T10:00:00+00:00",
  end_at: "2027-03-07T11:00:00+00:00",
  service_name: "Shiatsu Bodywork",
  client_name: "Ana",
  client_email: "ana@example.com",
  client_phone: "555",
  notes: "sore neck",
  first_visit: true,
  external_event_id: null,
  ...over,
});
const SITE = "https://site.test";

Deno.test("outbound: confirmed = upsert with summary/description, then complete with event id", async () => {
  const pushed: UpsertEventInput[] = [];
  const d = fakeDb({
    calendar_state: () => ok(connectedState()),
    outbox_claim: () => ok([row()]),
    outbox_complete: () => ok(),
  });
  const provider = fakeProvider({ upsertEvent: (i) => (pushed.push(i), Promise.resolve("evt")) });
  const r = await drainOutbox({ db: d.db, provider: () => provider, siteOrigin: SITE });
  assertEquals(pushed[0].bookingId, B);
  assertEquals(pushed[0].summary, "Shiatsu Bodywork – Ana");
  assertEquals([pushed[0].start, pushed[0].end], ["2027-03-07T10:00:00+00:00", "2027-03-07T11:00:00+00:00"]);
  for (const part of ["555", "ana@example.com", "First visit", "sore neck", `${SITE}/admin/appointments/${B}`]) {
    assertEquals(pushed[0].description.includes(part), true, part);
  }
  assertEquals(d.named("outbox_complete")[0].args, { p_booking_id: B, p_max_id: 7, p_external_event_id: "evt" });
  assertEquals(r, { status: "drained", done: 1, failed: 0 });
});

Deno.test("outbound: cancelled = delete stored id, else derived id; complete without id", async () => {
  for (const [ext, expected] of [["g-123", "g-123"], [null, "000000000000400080000000000000b5"]]) {
    const deleted: string[] = [];
    const d = fakeDb({
      calendar_state: () => ok(connectedState()),
      outbox_claim: () => ok([row({ status: "cancelled", external_event_id: ext })]),
      outbox_complete: () => ok(),
    });
    const provider = fakeProvider({ deleteEvent: (id) => (deleted.push(id), Promise.resolve()) });
    await drainOutbox({ db: d.db, provider: () => provider, siteOrigin: SITE });
    assertEquals(deleted, [expected]);
    assertEquals(d.named("outbox_complete")[0].args.p_external_event_id, null);
  }
});

Deno.test("outbound: completed/no_show = no Google call, just complete", async () => {
  const d = fakeDb({
    calendar_state: () => ok(connectedState()),
    outbox_claim: () => ok([row({ status: "completed" })]),
    outbox_complete: () => ok(),
  });
  await drainOutbox({ db: d.db, provider: () => fakeProvider({}), siteOrigin: SITE });
  assertEquals(d.named("outbox_complete").length, 1);
});

Deno.test("outbound: API error = outbox_fail with message, continues with next row", async () => {
  const B2 = "00000000-0000-4000-8000-0000000000b6";
  const d = fakeDb({
    calendar_state: () => ok(connectedState()),
    outbox_claim: () => ok([row(), row({ booking_id: B2, max_outbox_id: 9 })]),
    outbox_fail: () => ok(),
    outbox_complete: () => ok(),
  });
  let n = 0;
  const provider = fakeProvider({
    upsertEvent: () => n++ === 0 ? Promise.reject(new CalendarApiError(500, "boom")) : Promise.resolve("e2"),
  });
  const r = await drainOutbox({ db: d.db, provider: () => provider, siteOrigin: SITE });
  assertEquals(d.named("outbox_fail")[0].args.p_booking_id, B);
  assertEquals(d.named("outbox_fail")[0].args.p_max_id, 7);
  assertEquals(String(d.named("outbox_fail")[0].args.p_error).includes("calendar_api_500"), true);
  assertEquals(d.named("outbox_complete")[0].args.p_booking_id, B2);
  assertEquals(r, { status: "drained", done: 1, failed: 1 });
});

Deno.test("outbound: ReauthRequired stops drain, rows untouched (lease expires)", async () => {
  const d = fakeDb({ calendar_state: () => ok(connectedState()), outbox_claim: () => ok([row(), row()]) });
  const r = await drainOutbox({
    db: d.db,
    provider: () => fakeProvider({ upsertEvent: () => Promise.reject(new ReauthRequired()) }),
    siteOrigin: SITE,
  });
  assertEquals(r, { status: "reauth_required", done: 0, failed: 0 });
  assertEquals(d.calls.map((c) => c.fn), ["calendar_state", "outbox_claim"]);
});

Deno.test("outbound: not connected = skipped, nothing claimed", async () => {
  const d = fakeDb({ calendar_state: () => ok(connectedState({ status: "disconnected" })) });
  assertEquals(await drainOutbox({ db: d.db, provider: () => fakeProvider({}), siteOrigin: SITE }), {
    status: "skipped",
    done: 0,
    failed: 0,
  });
  assertEquals(d.named("outbox_claim").length, 0);
});
