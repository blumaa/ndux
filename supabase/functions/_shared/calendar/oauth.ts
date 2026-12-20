// Google OAuth 2.0 web-server flow. Docs: developers.google.com/identity/protocols/oauth2/web-server
import { base64url, fromBase64url, hmacKey, randomToken } from "../crypto.ts";
import { ReauthRequired } from "./provider.ts";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
// Narrowest scope covering events insert/patch/delete/list/watch on calendars she owns.
export const SCOPES = ["https://www.googleapis.com/auth/calendar.events.owned"];
const SKEW_MS = 60_000;

export type OAuthConfig = { clientId: string; clientSecret: string; redirectUri: string };

// offline = refresh token; consent = refresh token re-issued on reconnect.
export function consentUrl(cfg: OAuthConfig, state: string): string {
  const q = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `${AUTH_URL}?${q}`;
}

type TokenResponse = {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
  error?: string;
  error_description?: string;
};

async function postToken(fetch: typeof globalThis.fetch, form: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
  });
  const text = await res.text();
  let body: TokenResponse = {};
  try {
    body = JSON.parse(text);
  } catch { /* non-JSON error page: status carries the signal */ }
  return { status: res.status, ok: res.ok, body, text };
}

export async function exchangeCode(cfg: OAuthConfig, code: string, fetch: typeof globalThis.fetch) {
  const r = await postToken(fetch, {
    code,
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    redirect_uri: cfg.redirectUri,
    grant_type: "authorization_code",
  });
  if (!r.ok || !r.body.access_token) {
    throw new Error(`token_exchange_failed: ${r.status} ${r.body.error ?? r.text.slice(0, 200)}`);
  }
  return {
    accessToken: r.body.access_token,
    refreshToken: r.body.refresh_token ?? null,
    expiresIn: r.body.expires_in ?? 0,
    scope: r.body.scope ?? "",
  };
}

export type TokenGetterDeps = Omit<OAuthConfig, "redirectUri"> & {
  fetch: typeof globalThis.fetch;
  now: () => number; // ms
  loadRefreshToken: () => Promise<string | null>;
  onInvalidGrant: () => Promise<void>; // flag reauth_required
};

// Access token cached per isolate until 60 s before expiry.
export function createTokenGetter(d: TokenGetterDeps): () => Promise<string> {
  let cached: { token: string; expiresAt: number } | null = null;
  return async () => {
    if (cached && d.now() < cached.expiresAt - SKEW_MS) return cached.token;
    const refresh = await d.loadRefreshToken();
    if (!refresh) throw new ReauthRequired("no refresh token");
    const r = await postToken(d.fetch, {
      client_id: d.clientId,
      client_secret: d.clientSecret,
      refresh_token: refresh,
      grant_type: "refresh_token",
    });
    if (r.body.error === "invalid_grant") {
      await d.onInvalidGrant();
      throw new ReauthRequired(r.body.error_description ?? "invalid_grant");
    }
    if (!r.ok || !r.body.access_token) throw new Error(`token_refresh_failed: ${r.status} ${r.text.slice(0, 200)}`);
    cached = { token: r.body.access_token, expiresAt: d.now() + (r.body.expires_in ?? 0) * 1000 };
    return cached.token;
  };
}

// CSRF state: stateless HMAC(payload{exp,n}). Callback is a browser redirect: no JWT there.
export async function signState(secret: string, nowSec: number, ttlSec: number): Promise<string> {
  const payload = base64url(new TextEncoder().encode(JSON.stringify({ exp: nowSec + ttlSec, n: randomToken(12) })));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret, ["sign"]), new TextEncoder().encode(payload));
  return `${payload}.${base64url(new Uint8Array(sig))}`;
}

export async function verifyState(secret: string, state: string, nowSec: number): Promise<boolean> {
  const [payload, sig, extra] = state.split(".");
  if (!payload || !sig || extra !== undefined) return false;
  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(secret, ["verify"]),
      fromBase64url(sig),
      new TextEncoder().encode(payload),
    );
    if (!valid) return false;
    const { exp } = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
    return typeof exp === "number" && nowSec <= exp;
  } catch {
    return false; // malformed base64/JSON = forged
  }
}
