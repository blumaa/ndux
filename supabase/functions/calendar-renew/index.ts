// Cron (daily): renew push channel before Google expires it.
import { calendarDeps } from "../_shared/calendar/deps.ts";
import { renewChannel } from "../_shared/calendar/watch.ts";
import { randomToken } from "../_shared/crypto.ts";
import { createCronHandler } from "../_shared/cron.ts";
import { functionsBaseUrl } from "../_shared/env.ts";

const get = (k: string) => Deno.env.get(k);
const { db, provider } = calendarDeps(get);

Deno.serve(createCronHandler({
  secret: get("CRON_SECRET") ?? "",
  run: () =>
    renewChannel({
      db,
      provider,
      address: `${functionsBaseUrl(get)}/calendar-webhook`,
      now: () => new Date(),
      newId: () => crypto.randomUUID(),
      newToken: () => randomToken(32),
    }),
}));
