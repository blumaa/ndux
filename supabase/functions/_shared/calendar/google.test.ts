import { assertEquals, assertRejects } from "@std/assert";
import { createGoogleCalendar } from "./google.ts";
import { CalendarApiError, SyncTokenExpired } from "./provider.ts";
import { on, scriptedFetch } from "../testing.ts";

const BID = "0b7c9e2a-4f1d-4c3b-9a8e-1f2d3c4b5a69";
const EID = "0b7c9e2a4f1d4c3b9a8e1f2d3c4b5a69";
const input = {
  bookingId: BID,
  summary: "Massage: Ana",
  description: "d",
  start: "2027-03-03T16:00:00.000Z",
  end: "2027-03-03T17:00:00.000Z",
};
const make = (fetch: typeof globalThis.fetch) =>
  createGoogleCalendar({ calendarId: "primary", fetch, getAccessToken: () => Promise.resolve("at-1") });

Deno.test("upsert inserts with stable id + private tag + bearer token", async () => {
  const f = scriptedFetch([on("POST", "/calendars/primary/events", { json: { id: EID } })]);
  assertEquals(await make(f.fetch).upsertEvent(input), EID);
  const c = f.calls[0];
  assertEquals(c.url.href, "https://www.googleapis.com/calendar/v3/calendars/primary/events");
  assertEquals(c.headers.get("authorization"), "Bearer at-1");
  const body = JSON.parse(c.body);
  assertEquals(body.id, EID);
  assertEquals(body.extendedProperties, { private: { app_booking_id: BID } });
  assertEquals(body.start, { dateTime: input.start });
  assertEquals(body.status, "confirmed");
});

Deno.test("upsert: 409 duplicate id -> patch same id (restores deleted event)", async () => {
  const f = scriptedFetch([
    on("POST", "/events", {
      status: 409,
      json: { error: { code: 409, message: "The requested identifier already exists." } },
    }),
    on("PATCH", `/events/${EID}`, { json: { id: EID } }),
  ]);
  assertEquals(await make(f.fetch).upsertEvent(input), EID);
  const patch = JSON.parse(f.calls[1].body);
  assertEquals(patch.status, "confirmed");
  assertEquals("id" in patch, false);
});

Deno.test("upsert: other error surfaces as CalendarApiError", async () => {
  const f = scriptedFetch([on("POST", "/events", { status: 403, json: { error: { message: "rateLimitExceeded" } } })]);
  const e = await assertRejects(() => make(f.fetch).upsertEvent(input), CalendarApiError);
  assertEquals(e.status, 403);
});

Deno.test("delete: 204 ok; 404 and 410 treated as already gone", async () => {
  for (const status of [204, 404, 410]) {
    const f = scriptedFetch([on("DELETE", `/calendars/primary/events/${EID}`, { status })]);
    await make(f.fetch).deleteEvent(EID);
    assertEquals(f.calls.length, 1);
  }
});

Deno.test("delete: 500 throws", async () => {
  const f = scriptedFetch([on("DELETE", "/events/", { status: 500, text: "boom" })]);
  await assertRejects(() => make(f.fetch).deleteEvent(EID), CalendarApiError);
});

Deno.test("full sync: timeMin, singleEvents, showDeleted; follows pages; returns last page nextSyncToken", async () => {
  const f = scriptedFetch([
    (c) =>
      c.url.searchParams.get("pageToken") === null
        ? { json: { items: [{ id: "a" }], nextPageToken: "p2" } }
        : undefined,
    (c) =>
      c.url.searchParams.get("pageToken") === "p2"
        ? { json: { items: [{ id: "b" }], nextSyncToken: "s1" } }
        : undefined,
  ]);
  const r = await make(f.fetch).listChanges(null, { timeMin: new Date("2027-01-01T00:00:00Z") });
  assertEquals(r, { events: [{ id: "a" }, { id: "b" }], nextSyncToken: "s1" });
  const q = f.calls[0].url.searchParams;
  assertEquals(q.get("timeMin"), "2027-01-01T00:00:00.000Z");
  assertEquals(q.get("singleEvents"), "true");
  assertEquals(q.get("showDeleted"), "true");
  assertEquals(q.get("syncToken"), null);
  assertEquals(f.calls[1].url.searchParams.get("timeMin"), "2027-01-01T00:00:00.000Z");
});

Deno.test("incremental: syncToken, never timeMin; same syncToken on every page", async () => {
  const f = scriptedFetch([
    (c) => !c.url.searchParams.has("pageToken") ? { json: { items: [], nextPageToken: "p2" } } : undefined,
    () => ({ json: { items: [{ id: "c", status: "cancelled" }], nextSyncToken: "s2" } }),
  ]);
  const r = await make(f.fetch).listChanges("s1", { timeMin: new Date() });
  assertEquals(r.nextSyncToken, "s2");
  for (const c of f.calls) {
    assertEquals(c.url.searchParams.get("syncToken"), "s1");
    assertEquals(c.url.searchParams.has("timeMin"), false);
    assertEquals(c.url.searchParams.get("singleEvents"), "true");
  }
});

Deno.test("incremental: 410 Gone -> SyncTokenExpired", async () => {
  const f = scriptedFetch([
    on("GET", "/events", { status: 410, json: { error: { code: 410, message: "fullSyncRequired" } } }),
  ]);
  await assertRejects(() => make(f.fetch).listChanges("old"), SyncTokenExpired);
});

Deno.test("list without nextSyncToken on final page is an error", async () => {
  const f = scriptedFetch([on("GET", "/events", { json: { items: [] } })]);
  await assertRejects(() => make(f.fetch).listChanges(null), CalendarApiError);
});

Deno.test("watch posts web_hook channel; parses ms expiration", async () => {
  const f = scriptedFetch([on("POST", "/calendars/primary/events/watch", {
    json: {
      kind: "api#channel",
      id: "ch1",
      resourceId: "r1",
      resourceUri: "u",
      token: "tok",
      expiration: "1800000000000",
    },
  })]);
  const ch = await make(f.fetch).watch({
    channelId: "ch1",
    token: "tok",
    address: "https://x.test/functions/v1/calendar-webhook",
  });
  assertEquals(ch, { channelId: "ch1", resourceId: "r1", expiresAt: new Date(1800000000000) });
  assertEquals(JSON.parse(f.calls[0].body), {
    id: "ch1",
    type: "web_hook",
    address: "https://x.test/functions/v1/calendar-webhook",
    token: "tok",
  });
});

Deno.test("stop posts id + resourceId to channels/stop; 404 ok", async () => {
  const f = scriptedFetch([on("POST", "/calendar/v3/channels/stop", { status: 204 })]);
  await make(f.fetch).stop({ channelId: "ch1", resourceId: "r1" });
  assertEquals(JSON.parse(f.calls[0].body), { id: "ch1", resourceId: "r1" });
  const g = scriptedFetch([on("POST", "/channels/stop", { status: 404 })]);
  await make(g.fetch).stop({ channelId: "ch1", resourceId: "r1" });
});

Deno.test("calendar id is path-encoded", async () => {
  const f = scriptedFetch([on("DELETE", "/calendars/nicole%40example.com/events/", { status: 204 })]);
  await createGoogleCalendar({
    calendarId: "nicole@example.com",
    fetch: f.fetch,
    getAccessToken: () => Promise.resolve("t"),
  })
    .deleteEvent(EID);
});
