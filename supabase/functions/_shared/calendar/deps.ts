// Production wiring for calendar functions. Tests inject fakes instead.
import { serviceDb } from "../client.ts";
import { call } from "../db.ts";
import { type GetEnv, required } from "../env.ts";
import { createGoogleCalendar } from "./google.ts";
import { createTokenGetter } from "./oauth.ts";
import type { ProviderFor } from "./state.ts";

export function calendarDeps(get: GetEnv) {
  const db = serviceDb(get);
  const getAccessToken = createTokenGetter({
    clientId: required(get, "GOOGLE_CLIENT_ID"),
    clientSecret: required(get, "GOOGLE_CLIENT_SECRET"),
    fetch,
    now: Date.now,
    loadRefreshToken: () => call<string | null>(db, "calendar_refresh_token"),
    onInvalidGrant: () => call<void>(db, "calendar_set_status", { p_status: "reauth_required" }),
  });
  const provider: ProviderFor = (calendarId) => createGoogleCalendar({ calendarId, fetch, getAccessToken });
  return { db, provider };
}
