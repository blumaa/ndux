// Provider-neutral calendar port. Google is the only adapter today.

export type EventTime = { dateTime?: string; date?: string; timeZone?: string };

// Subset of Google Event resource the sync reads.
export type CalendarEvent = {
  id: string;
  status?: "confirmed" | "tentative" | "cancelled";
  transparency?: "opaque" | "transparent";
  start?: EventTime;
  end?: EventTime;
  extendedProperties?: { private?: Record<string, string> };
  attendees?: Array<{ self?: boolean; responseStatus?: string }>;
};

export type UpsertEventInput = {
  bookingId: string;
  summary: string;
  description: string;
  start: string; // RFC3339
  end: string;
};

export type ChangeSet = { events: CalendarEvent[]; nextSyncToken: string };

export type Channel = { channelId: string; resourceId: string; expiresAt: Date | null };

export interface CalendarProvider {
  upsertEvent(input: UpsertEventInput): Promise<string>; // returns event id
  deleteEvent(eventId: string): Promise<void>; // already gone = ok
  listChanges(syncToken: string | null, opts?: { timeMin?: Date }): Promise<ChangeSet>; // throws SyncTokenExpired
  watch(input: { channelId: string; token: string; address: string }): Promise<Channel>;
  stop(channel: { channelId: string; resourceId: string }): Promise<void>;
}

// Private extended property key tagging app-owned events.
export const BOOKING_TAG = "app_booking_id";

export class SyncTokenExpired extends Error {
  constructor() {
    super("sync_token_expired");
    this.name = "SyncTokenExpired";
  }
}

// Refresh token revoked/expired: admin must reconnect.
export class ReauthRequired extends Error {
  constructor(detail = "") {
    super(`reauth_required${detail ? `: ${detail}` : ""}`);
    this.name = "ReauthRequired";
  }
}

export class CalendarApiError extends Error {
  constructor(readonly status: number, readonly body: string) {
    super(`calendar_api_${status}: ${body.slice(0, 300)}`);
    this.name = "CalendarApiError";
  }
}
