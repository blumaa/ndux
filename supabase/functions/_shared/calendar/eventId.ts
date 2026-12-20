// Stable Google event id from booking uuid. Hex digits ⊂ base32hex (a-v0-9): uuid minus dashes is valid, 32 chars.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HEX32 = /^[0-9a-f]{32}$/;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value.toLowerCase());
}

export function eventIdForBooking(bookingId: string): string {
  const id = bookingId.toLowerCase();
  if (!UUID.test(id)) throw new Error(`not a uuid: ${bookingId}`);
  return id.replaceAll("-", "");
}

// Deleted events carry only `id` (no extendedProperties): map back by id.
export function bookingIdFromEventId(eventId: string): string | null {
  if (!HEX32.test(eventId)) return null;
  const h = eventId;
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
