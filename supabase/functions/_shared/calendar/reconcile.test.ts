import { assertEquals } from "@std/assert";
import { planInbound } from "./reconcile.ts";
import type { CalendarEvent } from "./provider.ts";

const BID = "0b7c9e2a-4f1d-4c3b-9a8e-1f2d3c4b5a69";
const t = (s: string) => ({ dateTime: s });

const foreign: CalendarEvent = {
  id: "dentist1",
  status: "confirmed",
  start: t("2027-03-03T10:00:00-06:00"),
  end: t("2027-03-03T11:00:00-06:00"),
};

Deno.test("untagged opaque event -> busy block", () => {
  assertEquals(planInbound([foreign]), {
    busy: [{
      event_id: "dentist1",
      start: "2027-03-03T10:00:00-06:00",
      end: "2027-03-03T11:00:00-06:00",
      all_day: false,
    }],
    removed: [],
    moves: [],
  });
});

Deno.test("transparency default is opaque; tentative still busy", () => {
  const p = planInbound([{ ...foreign, status: "tentative" }]);
  assertEquals(p.busy.length, 1);
});

Deno.test("transparent (free) event -> removed, not busy", () => {
  assertEquals(planInbound([{ ...foreign, transparency: "transparent" }]), {
    busy: [],
    removed: ["dentist1"],
    moves: [],
  });
});

Deno.test("declined invite -> removed", () => {
  const ev = { ...foreign, attendees: [{ self: true, responseStatus: "declined" }, { responseStatus: "accepted" }] };
  assertEquals(planInbound([ev]).removed, ["dentist1"]);
});

Deno.test("all-day event -> busy with date bounds + all_day flag", () => {
  const ev: CalendarEvent = { id: "vac", start: { date: "2027-03-03" }, end: { date: "2027-03-05" } };
  assertEquals(planInbound([ev]).busy, [{ event_id: "vac", start: "2027-03-03", end: "2027-03-05", all_day: true }]);
});

Deno.test("cancelled event (only id guaranteed) -> removed", () => {
  assertEquals(planInbound([{ id: "x1", status: "cancelled" }]), { busy: [], removed: ["x1"], moves: [] });
});

Deno.test("tagged event -> move to its current time", () => {
  const ev: CalendarEvent = {
    id: BID.replaceAll("-", ""),
    start: t("2027-03-03T12:00:00-06:00"),
    end: t("2027-03-03T13:00:00-06:00"),
    extendedProperties: { private: { app_booking_id: BID } },
  };
  assertEquals(planInbound([ev]), {
    busy: [],
    removed: [],
    moves: [{ booking_id: BID, event_id: ev.id, start: "2027-03-03T12:00:00-06:00", end: "2027-03-03T13:00:00-06:00" }],
  });
});

Deno.test("tagged event marked free is still a booking, never busy", () => {
  const ev: CalendarEvent = {
    id: "e1",
    transparency: "transparent",
    start: t("2027-03-03T12:00:00Z"),
    end: t("2027-03-03T13:00:00Z"),
    extendedProperties: { private: { app_booking_id: BID } },
  };
  const p = planInbound([ev]);
  assertEquals([p.busy.length, p.moves.length], [0, 1]);
});

Deno.test("tag with bad uuid or all-day tagged event ignored", () => {
  const bad: CalendarEvent = { ...foreign, id: "e2", extendedProperties: { private: { app_booking_id: "nope" } } };
  const allDay: CalendarEvent = {
    id: "e3",
    start: { date: "2027-03-03" },
    end: { date: "2027-03-04" },
    extendedProperties: { private: { app_booking_id: BID } },
  };
  assertEquals(planInbound([bad, allDay]), { busy: [], removed: [], moves: [] });
});

Deno.test("same id twice (changed mid-paging): last wins", () => {
  const p = planInbound([foreign, { id: "dentist1", status: "cancelled" }]);
  assertEquals(p, { busy: [], removed: ["dentist1"], moves: [] });
});

Deno.test("event missing times -> ignored", () => {
  assertEquals(planInbound([{ id: "weird" }]), { busy: [], removed: [], moves: [] });
});
