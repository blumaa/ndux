// Connection row as returned by calendar_state().
import { call, type Db } from "../db.ts";
import type { CalendarProvider } from "./provider.ts";

export type CalendarState = {
  calendar_id: string;
  status: "disconnected" | "connected" | "reauth_required";
  sync_token: string | null;
  channel_id: string | null;
  channel_resource_id: string | null;
  channel_expires_at: string | null;
  last_synced_at: string | null;
};

export async function loadState(db: Db): Promise<CalendarState | null> {
  const rows = await call<CalendarState[]>(db, "calendar_state");
  const s = rows?.[0];
  return s && s.status === "connected" && s.calendar_id ? s : null;
}

export type ProviderFor = (calendarId: string) => CalendarProvider;
