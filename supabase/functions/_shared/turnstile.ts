// Cloudflare Turnstile server-side check. Docs: developers.cloudflare.com/turnstile/get-started/server-side-validation/
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_TOKEN = 2048;
const TIMEOUT_MS = 10_000;

export async function verifyTurnstile(
  { secret, token, ip, fetch }: { secret: string; token: string; ip: string; fetch: typeof globalThis.fetch },
): Promise<boolean> {
  if (!token || token.length > MAX_TOKEN) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (ip !== "unknown") form.set("remoteip", ip);
  try {
    const res = await fetch(SITEVERIFY, { method: "POST", body: form, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return false;
    const body = await res.json() as { success?: boolean };
    return body.success === true;
  } catch {
    return false; // fail closed: outage = no booking via public form
  }
}
