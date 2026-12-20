// POST /book: public booking. Captcha + IP limit here; slot rules + per-email limit in book_slot (SQL).
import type { Db, DbError } from "../_shared/db.ts";
import { clientIp, corsHeadersFor, json, preflight } from "../_shared/http.ts";
import { sha256Hex } from "../_shared/crypto.ts";
import { verifyTurnstile } from "../_shared/turnstile.ts";

export type BookConfig = {
  siteOrigin: string;
  turnstileSecret: string; // "" = unset
  allowNoTurnstile: boolean; // dev only
  rateLimitSalt: string;
};
export type BookDeps = { db: Db; fetch: typeof globalThis.fetch; cfg: BookConfig };

const IP_BUCKET = "book_ip";
const IP_WINDOW_S = 3600;
const IP_MAX = 10; // attempts/hour/IP, success or not

// book_slot raise messages (P0001) -> HTTP status.
const SQL_ERRORS: Record<string, number> = {
  invalid_input: 400,
  rate_limited: 429,
  slot_unavailable: 422,
  slot_taken: 409,
  not_found: 404,
};
// Postgres cast failures on uuid/timestamptz args = bad client input.
const INPUT_SQLSTATES = new Set(["22P02", "22007", "22008"]);

type BookBody = {
  service_id: string;
  start: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  first_visit: boolean;
  website: string;
  turnstile_token: string;
};

function parseBody(raw: unknown): BookBody | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const str = (k: string, required: boolean) => typeof b[k] === "string" || (!required && b[k] == null);
  const valid = ["service_id", "start", "name", "email"].every((k) => str(k, true)) &&
    ["phone", "notes", "website", "turnstile_token"].every((k) => str(k, false)) &&
    (b.first_visit == null || typeof b.first_visit === "boolean");
  if (!valid) return null;
  const s = (k: string) => (b[k] as string | undefined) ?? "";
  return {
    service_id: s("service_id"),
    start: s("start"),
    name: s("name"),
    email: s("email"),
    phone: s("phone"),
    notes: s("notes"),
    website: s("website"),
    turnstile_token: s("turnstile_token"),
    first_visit: (b.first_visit as boolean | undefined) ?? false,
  };
}

function mapSqlError(e: DbError): [number, string] {
  if (e.code === "P0001" && e.message in SQL_ERRORS) return [SQL_ERRORS[e.message], e.message];
  if (e.code && INPUT_SQLSTATES.has(e.code)) return [400, "invalid_input"];
  return [500, "server_error"];
}

export function createBookHandler({ db, fetch, cfg }: BookDeps) {
  return async (req: Request): Promise<Response> => {
    const pre = preflight(req, cfg.siteOrigin);
    if (pre) return pre;
    const cors = corsHeadersFor(req, cfg.siteOrigin);
    const reply = (b: unknown, status = 200) => json(b, status, cors);
    const err = (code: string, status: number) => reply({ error: code }, status);

    if (req.method !== "POST") return err("method_not_allowed", 405);
    if ((!cfg.turnstileSecret && !cfg.allowNoTurnstile) || !cfg.rateLimitSalt) return err("server_misconfigured", 500);

    const body = parseBody(await req.json().catch(() => null));
    if (!body || body.website) return err("invalid_input", 400); // honeypot: bots fill hidden field

    const ip = clientIp(req);
    const limit = await db.rpc<boolean>("rate_limit_allow", {
      p_bucket: IP_BUCKET,
      p_key_hash: await sha256Hex(ip + cfg.rateLimitSalt),
      p_window_seconds: IP_WINDOW_S,
      p_max: IP_MAX,
    });
    if (limit.error) {
      console.error("rate_limit_allow", limit.error.message);
      return err("server_error", 500);
    }
    if (limit.data !== true) return err("rate_limited", 429);

    if (cfg.turnstileSecret) {
      const human = await verifyTurnstile({ secret: cfg.turnstileSecret, token: body.turnstile_token, ip, fetch });
      if (!human) return err("captcha_failed", 403);
    }

    const { data, error } = await db.rpc<Array<{ booking_id: string; manage_token: string }>>("book_slot", {
      p_service: body.service_id,
      p_start: body.start,
      p_name: body.name,
      p_email: body.email,
      p_phone: body.phone,
      p_notes: body.notes,
      p_first_visit: body.first_visit,
    });
    if (error) {
      const [status, code] = mapSqlError(error);
      if (status === 500) console.error("book_slot", error.message);
      return err(code, status);
    }
    const row = data?.[0];
    if (!row) return err("server_error", 500);
    return reply({ booking_id: row.booking_id, manage_token: row.manage_token });
  };
}
