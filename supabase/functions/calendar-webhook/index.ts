import { calendarDeps } from "../_shared/calendar/deps.ts";
import { runInboundSync } from "../_shared/calendar/inbound.ts";
import { background } from "../_shared/runtime.ts";
import { createWebhookHandler } from "./handler.ts";

const { db, provider } = calendarDeps((k) => Deno.env.get(k));

Deno.serve(createWebhookHandler({
  db,
  background,
  sync: () => runInboundSync({ db, provider, now: () => new Date() }),
}));
