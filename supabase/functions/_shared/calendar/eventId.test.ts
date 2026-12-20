import { assertEquals, assertMatch } from "@std/assert";
import { bookingIdFromEventId, eventIdForBooking } from "./eventId.ts";

const ID = "0b7c9e2a-4f1d-4c3b-9a8e-1f2d3c4b5a69";

Deno.test("event id: base32hex-safe, 5..1024 chars, stable", () => {
  const id = eventIdForBooking(ID);
  assertMatch(id, /^[a-v0-9]{5,1024}$/);
  assertEquals(id, eventIdForBooking(ID));
  assertEquals(id, eventIdForBooking(ID.toUpperCase()));
});

Deno.test("event id round-trips to booking id", () => {
  assertEquals(bookingIdFromEventId(eventIdForBooking(ID)), ID);
});

Deno.test("foreign or recurring-instance ids do not map to a booking", () => {
  assertEquals(bookingIdFromEventId("abc123def"), null);
  assertEquals(bookingIdFromEventId(eventIdForBooking(ID) + "_20270303T150000Z"), null);
});

Deno.test("non-uuid booking id rejected", () => {
  let threw = false;
  try {
    eventIdForBooking("nope");
  } catch {
    threw = true;
  }
  assertEquals(threw, true);
});
