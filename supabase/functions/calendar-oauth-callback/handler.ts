// Google redirects the admin's browser here. No JWT: CSRF guard = HMAC-signed state from calendar-connect.
import { call, type Db } from "../_shared/db.ts";
import { exchangeCode, type OAuthConfig, verifyState } from "../_shared/calendar/oauth.ts";
import type { CalendarProvider } from "../_shared/calendar/provider.ts";
import { runInboundSync } from "../_shared/calendar/inbound.ts";
import { renewChannel } from "../_shared/calendar/watch.ts";

const CALENDAR_ID = "primary"; // Nicole's own calendar

export type CallbackDeps = {
  db: Db;
  fetch: typeof globalThis.fetch;
  cfg: OAuthConfig & { stateSecret: string; siteOrigin: string };
  nowSec: () => number;
  now: () => Date;
  providerWithToken: (calendarId: string, accessToken: string) => CalendarProvider;
  webhookAddress: string;
  newId: () => string;
  newToken: () => string;
};

export function createCallbackHandler(d: CallbackDeps) {
  const site = d.cfg.siteOrigin.split(",")[0].trim();
  const back = (q: Record<string, string>) =>
    new Response(null, {
      status: 302,
      headers: { location: `${site}/admin/booking-settings?${new URLSearchParams(q)}` },
    });
  const fail = (reason: string) => back({ calendar: "error", reason });

  return async (req: Request): Promise<Response> => {
    const q = new URL(req.url).searchParams;
    if (q.get("error")) return fail(q.get("error") === "access_denied" ? "access_denied" : "oauth_error");
    if (!(await verifyState(d.cfg.stateSecret, q.get("state") ?? "", d.nowSec()))) return fail("invalid_state");
    const code = q.get("code");
    if (!code) return fail("invalid_state");

    try {
      const tok = await exchangeCode(d.cfg, code, d.fetch);
      if (!tok.refreshToken) return fail("no_refresh_token");
      await call(d.db, "calendar_store_refresh_token", { p_token: tok.refreshToken });
      await call(d.db, "calendar_connect", { p_calendar_id: CALENDAR_ID });

      const provider = () => d.providerWithToken(CALENDAR_ID, tok.accessToken);
      // Watch first: changes during the full sync still trigger a ping.
      await renewChannel({
        db: d.db,
        provider,
        address: d.webhookAddress,
        now: d.now,
        newId: d.newId,
        newToken: d.newToken,
        force: true,
      });
      await runInboundSync({ db: d.db, provider, now: d.now }, { full: true });
      return back({ calendar: "connected" });
    } catch (e) {
      console.error("oauth callback failed", String(e));
      return fail("server_error");
    }
  };
}
