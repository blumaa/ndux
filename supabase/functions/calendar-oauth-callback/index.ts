import { serviceDb } from "../_shared/client.ts";
import { createGoogleCalendar } from "../_shared/calendar/google.ts";
import { randomToken } from "../_shared/crypto.ts";
import { functionsBaseUrl, required } from "../_shared/env.ts";
import { createCallbackHandler } from "./handler.ts";

const get = (k: string) => Deno.env.get(k);
const base = functionsBaseUrl(get);

Deno.serve(createCallbackHandler({
  db: serviceDb(get),
  fetch,
  cfg: {
    clientId: required(get, "GOOGLE_CLIENT_ID"),
    clientSecret: required(get, "GOOGLE_CLIENT_SECRET"),
    redirectUri: `${base}/calendar-oauth-callback`,
    stateSecret: required(get, "OAUTH_STATE_SECRET"),
    siteOrigin: get("SITE_ORIGIN") ?? "",
  },
  nowSec: () => Math.floor(Date.now() / 1000),
  now: () => new Date(),
  providerWithToken: (calendarId, accessToken) =>
    createGoogleCalendar({ calendarId, fetch, getAccessToken: () => Promise.resolve(accessToken) }),
  webhookAddress: `${base}/calendar-webhook`,
  newId: () => crypto.randomUUID(),
  newToken: () => randomToken(32),
}));
