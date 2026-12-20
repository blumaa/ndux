// Cron fallback (every 10 min): missed pings, expired channel.
import { calendarDeps } from "../_shared/calendar/deps.ts";
import { runInboundSync } from "../_shared/calendar/inbound.ts";
import { createCronHandler } from "../_shared/cron.ts";

const get = (k: string) => Deno.env.get(k);
const { db, provider } = calendarDeps(get);

Deno.serve(createCronHandler({
  secret: get("CRON_SECRET") ?? "",
  run: () => runInboundSync({ db, provider, now: () => new Date() }),
}));
