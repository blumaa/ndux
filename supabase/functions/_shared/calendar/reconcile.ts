// Pure: Google change list -> DB write plan. SQL (sync_apply_inbound) applies it in one transaction.
import { isUuid } from "./eventId.ts";
import { BOOKING_TAG, type CalendarEvent } from "./provider.ts";

export type BusyBlock = { event_id: string; start: string; end: string; all_day: boolean };
export type BookingMove = { booking_id: string; event_id: string; start: string; end: string };
// removed: drop busy row + cancel booking whose event this was (SQL matches external_event_id or derived id).
export type InboundPlan = { busy: BusyBlock[]; removed: string[]; moves: BookingMove[] };

type Action = { kind: "busy"; v: BusyBlock } | { kind: "removed" } | { kind: "move"; v: BookingMove } | {
  kind: "skip";
};

function classify(ev: CalendarEvent): Action {
  if (ev.status === "cancelled") return { kind: "removed" };

  const tag = ev.extendedProperties?.private?.[BOOKING_TAG];
  if (tag !== undefined) {
    // App-owned: follow her edits. All-day or bad tag = not ours to interpret.
    const s = ev.start?.dateTime, e = ev.end?.dateTime;
    if (!isUuid(tag) || !s || !e) return { kind: "skip" };
    return { kind: "move", v: { booking_id: tag.toLowerCase(), event_id: ev.id, start: s, end: e } };
  }

  // Free time or declined invite: never blocks (may have blocked before -> remove).
  if (ev.transparency === "transparent") return { kind: "removed" };
  if (ev.attendees?.some((a) => a.self && a.responseStatus === "declined")) return { kind: "removed" };

  if (ev.start?.dateTime && ev.end?.dateTime) {
    return { kind: "busy", v: { event_id: ev.id, start: ev.start.dateTime, end: ev.end.dateTime, all_day: false } };
  }
  if (ev.start?.date && ev.end?.date) {
    // Local dates: SQL converts with booking_settings.timezone.
    return { kind: "busy", v: { event_id: ev.id, start: ev.start.date, end: ev.end.date, all_day: true } };
  }
  return { kind: "skip" };
}

export function planInbound(events: CalendarEvent[]): InboundPlan {
  // Last occurrence wins: an event changed mid-paging can appear twice.
  const latest = new Map<string, CalendarEvent>();
  for (const ev of events) {
    latest.delete(ev.id);
    latest.set(ev.id, ev);
  }

  const plan: InboundPlan = { busy: [], removed: [], moves: [] };
  for (const ev of latest.values()) {
    const a = classify(ev);
    if (a.kind === "busy") plan.busy.push(a.v);
    else if (a.kind === "move") plan.moves.push(a.v);
    else if (a.kind === "removed") plan.removed.push(ev.id);
  }
  return plan;
}
