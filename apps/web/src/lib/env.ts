import * as z from 'zod/mini';

// Every VITE_* value the app reads. Parsed once; a bad deploy fails loud at boot, not mid-click.
const schema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().check(z.minLength(1)),
  VITE_SITE_URL: z.url(),
  VITE_TURNSTILE_SITE_KEY: z.optional(z.string().check(z.minLength(1))),
  // `vite --mode demo`: content from /demo/*.json, no backend. Local preview before Supabase exists.
  VITE_DEMO: z.optional(z.literal('1')),
});

export type Env = {
  supabaseUrl: string;
  supabaseKey: string;
  siteUrl: string;
  turnstileSiteKey?: string;
  demo: boolean;
};

const trim = (url: string) => url.replace(/\/+$/, '');

/** Vite reads `KEY=` as "": same as unset, so optional keys stay optional. */
const dropEmpty = (raw: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== ''));

export function parseEnv(raw: Record<string, unknown>): Env {
  const result = schema.safeParse(dropEmpty(raw));
  if (!result.success) {
    const keys = result.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Invalid env: ${keys}. See docs/RUNBOOK.md.`);
  }
  const e = result.data;
  return {
    supabaseUrl: trim(e.VITE_SUPABASE_URL),
    supabaseKey: e.VITE_SUPABASE_PUBLISHABLE_KEY,
    siteUrl: trim(e.VITE_SITE_URL),
    turnstileSiteKey: e.VITE_TURNSTILE_SITE_KEY,
    demo: e.VITE_DEMO === '1',
  };
}

export const env: Env = parseEnv(import.meta.env);
