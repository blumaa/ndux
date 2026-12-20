// Cron (every minute, only when outbox has due rows): DB -> Google.
import { calendarDeps } from "../_shared/calendar/deps.ts";
import { drainOutbox } from "../_shared/calendar/outbound.ts";
import { createCronHandler } from "../_shared/cron.ts";

const get = (k: string) => Deno.env.get(k);
const { db, provider } = calendarDeps(get);
const siteOrigin = (get("SITE_ORIGIN") ?? "").split(",")[0].trim();

Deno.serve(createCronHandler({
  secret: get("CRON_SECRET") ?? "",
  run: () => drainOutbox({ db, provider, siteOrigin }),
}));
