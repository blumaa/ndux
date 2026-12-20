// HTTP helpers shared by all functions.
import { corsHeaders } from "@supabase/supabase-js/cors";

type Headers = Record<string, string>;

// Allow-list (comma separated SITE_ORIGIN) instead of "*": browser calls only from the site.
export function corsHeadersFor(req: Request, allowed: string): Headers {
  const { "Access-Control-Allow-Origin": _star, ...base } = corsHeaders;
  const origin = req.headers.get("origin");
  const list = allowed.split(",").map((s) => s.trim()).filter(Boolean);
  const h: Headers = { ...base, "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
  if (origin && list.includes(origin)) h["Access-Control-Allow-Origin"] = origin;
  return h;
}

export function preflight(req: Request, allowed: string): Response | null {
  return req.method === "OPTIONS" ? new Response(null, { status: 204, headers: corsHeadersFor(req, allowed) }) : null;
}

export function json(body: unknown, status = 200, headers: Headers = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, "content-type": "application/json" } });
}

// Supabase edge gateway sets x-forwarded-for; first hop = client.
export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}
