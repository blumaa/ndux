# Runbook

## Setup
- Node 24 + pnpm 10 via asdf (`.tool-versions`). `pnpm install` (sets git hooks path).
- Postgres 16 via Homebrew for SQL tests. Deno for function tests.
- `apps/web/.env.local`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SITE_URL`, `VITE_TURNSTILE_SITE_KEY`.

## Daily
- `pnpm dev`: http://localhost:5173 (needs Supabase env).
- Demo, no backend: `pnpm demo:data` once, then `pnpm dev:demo`.
- `pnpm test`: vitest. `pnpm test:sql`: migrations into throwaway DB `wildcrocus_test` + `supabase/tests/*.test.sql` (filter: `pnpm test:sql content`). `pnpm test:functions`: deno.
- `pnpm verify`: every gate. Pre-push hook runs it.

## Accounts to create (user)
- Google Cloud: project, enable Calendar API, OAuth client (web). Redirect URI `https://<ref>.supabase.co/functions/v1/calendar-oauth-callback`. Scope `calendar.events.owned`. Consent screen publish "In production". Free.
- Cloudflare Turnstile: site (domain = Vercel domain) gives site key + secret. Free.

## First push to hosted Supabase (user)
0. CLI pinned in repo (`supabase@3.7.0` devDependency). Use `pnpm exec supabase`, not Homebrew (stale 2.x).
1. DONE. Project `ndux`, ref `grrbhmaqpkdmxifrhqcf` (us-east-1). `npx supabase link --project-ref grrbhmaqpkdmxifrhqcf`. New ref: update `SUPABASE_HOST` in `csp.test.ts` + `vercel.json`.
2. DONE 2026-12-20. `pnpm db:push` (17 migrations).
3. DONE. `pnpm db:types`.
4. DONE (admin = project owner's account). Signup off on hosted via minimal-config push (only `auth.enable_signup` + `auth.email.enable_signup`; full `config push` would apply dev defaults). New admin: Auth admin API or dashboard add user, `update public.profiles set role='admin' where id='<uid>';` (insert if missing).
5. DONE (16 files). Images: `SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SECRET_KEY=sb_secret_... pnpm media:import`.
6. Auth URL config: site URL + redirect `https://<vercel-domain>/admin/**`.
7. DONE. Functions: `pnpm exec supabase functions deploy book calendar-connect calendar-oauth-callback calendar-renew calendar-webhook sync-inbound sync-outbound --use-api` (no Docker). `config.toml` gives each `verify_jwt=false` + shared `import_map` (test: `scripts/functions-config.test.mjs`). Google functions exit at boot until Google secrets set.
8. PARTLY DONE: `RATE_LIMIT_SALT`, `OAUTH_STATE_SECRET`, `CRON_SECRET` set (random). Still need `SITE_ORIGIN`, `TURNSTILE_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Command: `supabase secrets set SITE_ORIGIN=https://<vercel-domain> TURNSTILE_SECRET=... RATE_LIMIT_SALT=<random> GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... OAUTH_STATE_SECRET=<random> CRON_SECRET=<random>`.
9. DONE (Vault `project_url` + `cron_secret`, 4 cron jobs). Ticks skip Edge calls until calendar connected. SQL editor: `select vault.create_secret('https://<ref>.supabase.co','project_url');` and `select vault.create_secret('<same CRON_SECRET>','cron_secret');` then `select public.calendar_cron_install();`.
10. Admin, Booking settings: "Connect Google Calendar". Set real hours, overrides, prices.

## Deploy (user)
- Vercel project root `apps/web` (`vercel.json` holds build, CSP, cache, rewrite).
- Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SITE_URL`, `VITE_TURNSTILE_SITE_KEY`.
- After deploy: Search Console, submit `https://<domain>/sitemap.xml`.
- Use Homebrew `vercel`, not asdf shim.

## Costs
- Turnstile, Google Calendar API: free.
- Supabase Edge Functions: Free plan 500K invocations/month, Pro 2M then $2 per 1M. Cron ≈ 50K/month.
