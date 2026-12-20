import { serviceDb } from "../_shared/client.ts";
import { createBookHandler } from "./handler.ts";

const get = (k: string) => Deno.env.get(k);
const handler = createBookHandler({
  db: serviceDb(get),
  fetch,
  cfg: {
    siteOrigin: get("SITE_ORIGIN") ?? "",
    turnstileSecret: get("TURNSTILE_SECRET") ?? "",
    allowNoTurnstile: get("ALLOW_NO_TURNSTILE") === "1",
    rateLimitSalt: get("RATE_LIMIT_SALT") ?? "",
  },
});

Deno.serve(handler);
