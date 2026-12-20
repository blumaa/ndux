// DB -> Google. Drains calendar_outbox; op derived from current booking status.
import { call, type Db } from "../db.ts";
import { eventIdForBooking } from "./eventId.ts";
import { ReauthRequired } from "./provider.ts";
import { loadState, type ProviderFor } from "./state.ts";

export type OutboxRow = {
  booking_id: string;
  max_outbox_id: number;
  status: string;
  start_at: string;
  end_at: string;
  service_name: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  notes: string;
  first_visit: boolean;
  external_event_id: string | null;
};
export type OutboundDeps = { db: Db; provider: ProviderFor; siteOrigin: string; limit?: number };
export type OutboundResult = { status: "skipped" | "drained" | "reauth_required"; done: number; failed: number };

export function describe(r: OutboxRow, siteOrigin: string): string {
  return [
    r.client_phone && `Phone: ${r.client_phone}`,
    r.client_email && `Email: ${r.client_email}`,
    r.first_visit && "First visit",
    r.notes && `Notes: ${r.notes}`,
    `${siteOrigin}/admin/appointments/${r.booking_id}`,
  ].filter(Boolean).join("\n");
}

export async function drainOutbox(d: OutboundDeps): Promise<OutboundResult> {
  const out: OutboundResult = { status: "skipped", done: 0, failed: 0 };
  const state = await loadState(d.db);
  if (!state) return out;
  out.status = "drained";
  const provider = d.provider(state.calendar_id);
  const rows = await call<OutboxRow[]>(d.db, "outbox_claim", { p_limit: d.limit ?? 20 }) ?? [];

  for (const r of rows) {
    try {
      let eventId: string | null = null;
      if (r.status === "confirmed") {
        eventId = await provider.upsertEvent({
          bookingId: r.booking_id,
          summary: `${r.service_name} – ${r.client_name}`,
          description: describe(r, d.siteOrigin),
          start: r.start_at,
          end: r.end_at,
        });
      } else if (r.status === "cancelled") {
        await provider.deleteEvent(r.external_event_id ?? eventIdForBooking(r.booking_id));
      } // completed/no_show: event stays as history
      await call(d.db, "outbox_complete", {
        p_booking_id: r.booking_id,
        p_max_id: r.max_outbox_id,
        p_external_event_id: eventId,
      });
      out.done++;
    } catch (e) {
      if (e instanceof ReauthRequired) return { ...out, status: "reauth_required" }; // lease lapses; retried after reconnect
      out.failed++;
      await call(d.db, "outbox_fail", { p_booking_id: r.booking_id, p_max_id: r.max_outbox_id, p_error: String(e) });
    }
  }
  return out;
}
