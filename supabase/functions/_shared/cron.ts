// Cron-only endpoints (pg_cron + pg_net). Auth = shared CRON_SECRET header, not the service key
// (pg_net request rows are readable in net.http_request_queue).
import { timingSafeEqual } from "./crypto.ts";
import { json } from "./http.ts";
import { ReauthRequired } from "./calendar/provider.ts";

export function createCronHandler({ secret, run }: { secret: string; run: () => Promise<unknown> }) {
  return async (req: Request): Promise<Response> => {
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    const given = req.headers.get("x-cron-secret") ?? "";
    if (!secret || !(await timingSafeEqual(given, secret))) return json({ error: "unauthorized" }, 401);
    try {
      return json(await run());
    } catch (e) {
      if (e instanceof ReauthRequired) return json({ status: "reauth_required" });
      console.error("cron job failed", String(e));
      return json({ error: "server_error" }, 500);
    }
  };
}
