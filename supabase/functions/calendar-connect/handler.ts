// Admin-only: returns Google consent URL. SPA navigates there.
import { corsHeadersFor, json, preflight } from "../_shared/http.ts";
import { consentUrl, type OAuthConfig, signState } from "../_shared/calendar/oauth.ts";

const STATE_TTL_S = 600;

export type ConnectDeps = {
  cfg: OAuthConfig & { stateSecret: string; siteOrigin: string };
  nowSec: () => number;
  isAdmin: (authorization: string) => Promise<boolean>; // is_admin() RPC with caller JWT
};

export function createConnectHandler({ cfg, nowSec, isAdmin }: ConnectDeps) {
  return async (req: Request): Promise<Response> => {
    const pre = preflight(req, cfg.siteOrigin);
    if (pre) return pre;
    const cors = corsHeadersFor(req, cfg.siteOrigin);
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, cors);

    const auth = req.headers.get("authorization");
    if (!auth?.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401, cors);
    const admin = await isAdmin(auth).catch(() => false);
    if (!admin) return json({ error: "forbidden" }, 403, cors);

    const state = await signState(cfg.stateSecret, nowSec(), STATE_TTL_S);
    return json({ url: consentUrl(cfg, state) }, 200, cors);
  };
}
