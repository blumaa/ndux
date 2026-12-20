// Google Calendar API v3 adapter. Injected fetch + access-token getter: no globals, testable offline.
// Docs: developers.google.com/workspace/calendar/api/v3/reference/events, guides/sync, guides/push.
import { eventIdForBooking } from "./eventId.ts";
import {
  BOOKING_TAG,
  CalendarApiError,
  type CalendarEvent,
  type CalendarProvider,
  type Channel,
  SyncTokenExpired,
  type UpsertEventInput,
} from "./provider.ts";

const BASE = "https://www.googleapis.com/calendar/v3";

export type GoogleDeps = {
  calendarId: string;
  fetch: typeof globalThis.fetch;
  getAccessToken: () => Promise<string>;
};

type EventsPage = { items?: CalendarEvent[]; nextPageToken?: string; nextSyncToken?: string };
type ChannelResponse = { id: string; resourceId: string; expiration?: string };

export function createGoogleCalendar({ calendarId, fetch, getAccessToken }: GoogleDeps): CalendarProvider {
  const events = `${BASE}/calendars/${encodeURIComponent(calendarId)}/events`;

  async function send(method: string, url: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { authorization: `Bearer ${await getAccessToken()}` };
    if (body !== undefined) headers["content-type"] = "application/json";
    return fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  }

  async function fail(res: Response): Promise<never> {
    throw new CalendarApiError(res.status, await res.text());
  }

  function eventBody(input: UpsertEventInput) {
    return {
      summary: input.summary,
      description: input.description,
      start: { dateTime: input.start },
      end: { dateTime: input.end },
      status: "confirmed", // un-deletes a cancelled event on patch
      extendedProperties: { private: { [BOOKING_TAG]: input.bookingId } },
    };
  }

  return {
    // Insert with client id; 409 = id exists (earlier attempt or deleted event) -> patch it.
    async upsertEvent(input) {
      const id = eventIdForBooking(input.bookingId);
      const res = await send("POST", events, { id, ...eventBody(input) });
      if (res.ok) return ((await res.json()) as { id: string }).id;
      if (res.status !== 409) return fail(res);
      await res.body?.cancel();
      const patched = await send("PATCH", `${events}/${id}`, eventBody(input));
      if (!patched.ok) return fail(patched);
      return ((await patched.json()) as { id: string }).id;
    },

    async deleteEvent(eventId) {
      const res = await send("DELETE", `${events}/${encodeURIComponent(eventId)}`);
      if (res.ok || res.status === 404 || res.status === 410) {
        await res.body?.cancel();
        return;
      }
      return fail(res);
    },

    // syncToken forbids timeMin; other params must match the initial full sync (singleEvents, showDeleted).
    async listChanges(syncToken, opts = {}) {
      const all: CalendarEvent[] = [];
      let pageToken: string | undefined;
      for (;;) {
        const q = new URLSearchParams({ singleEvents: "true", showDeleted: "true", maxResults: "250" });
        if (syncToken) q.set("syncToken", syncToken);
        else if (opts.timeMin) q.set("timeMin", opts.timeMin.toISOString());
        if (pageToken) q.set("pageToken", pageToken);

        const res = await send("GET", `${events}?${q}`);
        if (res.status === 410) {
          await res.body?.cancel();
          throw new SyncTokenExpired();
        }
        if (!res.ok) return fail(res);
        const page = (await res.json()) as EventsPage;
        all.push(...(page.items ?? []));
        if (page.nextPageToken) {
          pageToken = page.nextPageToken;
          continue;
        }
        if (!page.nextSyncToken) throw new CalendarApiError(200, "last page without nextSyncToken");
        return { events: all, nextSyncToken: page.nextSyncToken };
      }
    },

    async watch({ channelId, token, address }): Promise<Channel> {
      const res = await send("POST", `${events}/watch`, { id: channelId, type: "web_hook", address, token });
      if (!res.ok) return fail(res);
      const ch = (await res.json()) as ChannelResponse;
      return {
        channelId: ch.id,
        resourceId: ch.resourceId,
        expiresAt: ch.expiration ? new Date(Number(ch.expiration)) : null,
      };
    },

    async stop({ channelId, resourceId }) {
      const res = await send("POST", `${BASE}/channels/stop`, { id: channelId, resourceId });
      if (res.ok || res.status === 404) {
        await res.body?.cancel();
        return;
      }
      return fail(res);
    },
  };
}
