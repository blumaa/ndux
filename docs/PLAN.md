# Plan + decision log

Full approved plan: `~/.claude/plans/my-friend-asked-me-wise-gizmo-*.md` (copy of key points below).

## Build order
All 11 steps DONE locally (2026-12-20). Supabase push + deploy pending (user, see RUNBOOK).
1. Scaffold: workspace, Vite, data router, MDS + brand tokens, ESLint layering, vitest, gates, docs.
2. Supabase: migrations, RLS, contact RPC, SQL tests (type gen deferred, D5).
3. `lib/` + `api/`: supabase client, queryKeys, write helper, session, gate.
4. Seed EN + ES (`20261220100600`), image import (`pnpm media:import`).
5. Public routes, shared components, Seo, sitemap, robots.
6. Admin: login, gate, localized inputs, CRUD per feature, site copy, media, inbox.
7. Booking engine SQL + tests (`20261220100700`-`101000`).
8. Booking UI + `book` Edge Function + Turnstile.
9. Admin appointments (FullCalendar), booking settings, clients.
10. Calendar sync (Google behind adapter): OAuth, outbox, webhook, inbound, renew, cron.
11. `vercel.json`, CSP + cache tests, budget gate.

## Decisions
- D1 Pure client SPA. No SSR, no prerender. Admin save live on next fetch, no redeploy.
- D2 URL locale prefix `/en`, `/es` (hreflang needs distinct URLs). Bare `/` redirects by stored choice, then browser. `wc-lang` written only on toggle.
- D3 Localized content = jsonb `{en, es}` (domain `localized`, `en` required). `localize()` falls back to EN.
- D4 Writes: admin RLS policies + client helper always `.select().single()`, so RLS refusal errors instead of silent 204. Booking + contact via `SECURITY DEFINER` RPCs.
- D5 No Docker, so no `supabase gen types` yet. Api mappers parse rows with zod. After first push: `pnpm db:types`, then type rows from `database.types.ts`.
- D6 SQL tests: in-repo `_shim.sql` + `_assert.sql` on Homebrew Postgres, BEGIN/ROLLBACK per file. No pgTAP.
- D7 Timezone `America/Chicago`.
- D-budget Public entry JS ≤ 175 KB gz (plan said 120). Measured step 1: 131 KB gz before supabase-js; react-dom + react-router ≈ 90 KB gz floor. Final: 173.5 KB gz, limit stays 175.
- D8 i18n parity checked by vitest (`locales.test.ts`), not a separate script.
- D9 404: route `data(…, {status: 404})` + `<meta name="robots" content="noindex">` hoisted by React 19. Inner error boundary keeps site chrome.
- D10 Logo art on white: `mix-blend-mode: multiply` over cream page.
- D11 zod/mini for row parsing (smaller bundle).
- D12 Links: `ButtonLink` (router) + `HrefLink` (external). No raw `<a>` for routes.
- D13 Demo mode `VITE_DEMO=1` (`pnpm demo:data`, `pnpm dev:demo`): fixture content, local media, fake booking. No admin in demo.
- D14 sitemap.xml + robots.txt from Vite plugin `seoFiles`; emitted only when `VITE_SITE_URL` set. Static pages only (posts: backlog).
- D15 List order via `admin_reorder` RPC. Config tables (hours, overrides, time off, services) share generic CRUD.
- D16 Images: webp via sips, 2048 + 640 widths. Import script uploads with upsert + 1 yr cache.
- D17 Editable short copy = `site_copy` overlay on i18n bundle (admin editor).
- D18 Client month view: react-day-picker 10. Week strip custom.
- D19 `next_slot` + `get_booking_info` RPCs. `ApiError` code `not_found` for bad manage token.
- D20 Google OAuth: consent screen "In production", scope `calendar.events.owned` (non-sensitive, no verification, no 7-day expiry). Supersedes plan's Personal mode.
- D21 Admin calendar: FullCalendar 7.2 single package, classic theme mapped to tokens. Clients = `client_key` (email/phone) via `admin_clients`.
- D22 OAuth callback redirects to `/admin/booking-settings`.
- D23 Shared: `formatWhen` in `lib/date`; `AdminPage` in `components`; `useUiLang`; `SingletonForm`. `BookingSettingsPage` composed in `app/` (features never import features).
- D24 CSP: no inline `<style>` (Vite minifies it, hash drifts); background set via CSSOM in hashed pre-paint script. Tiptap `injectCSS: false` + ProseMirror CSS files. Supabase host pinned to project ref `grrbhmaqpkdmxifrhqcf` (test constant `SUPABASE_HOST`).
- D25 Root route `HydrateFallback: () => null`; loader-only routes get `element: null` (silences RR warnings).
- D26 Storage auth: `sb_secret_` key = `apikey` header only; legacy JWT = `apikey` + Bearer.
- D27 Faithful restore (owner, 2026-12-20): match old site. Nav lists Home + Writings (always). Home: reviews CTA + 3 link rows. Services: no per-service price/duration badges; one price list after "Pricing info" text, tips after. All classes active. Credential titles link out (`credentials.url`). Contact: notes above form. Booking step still shows duration + price.
- D28 Map: OpenStreetMap embed iframe (free, no key), pin from `site_settings.map_lat/map_lng` (admin `coordinate` field; blank = no map). CSP `frame-src` adds `https://www.openstreetmap.org`.
- D29 Desktop nav from 1280px (8 pages, one line, EN + ES); drawer below.

## Open questions (Nicole)
- Which calendar app (Google, Apple, Outlook)? Decides sync adapter.
- Old Espanol page email `triplehearthealing@gmail.com`: whose? Not seeded.
- Postal code 55403 (contact page) vs 55407 (old footer). Seeded 55403.
- Mind-Body Skills Group class (2023 dates) + Ancestors course: shown again (faithful restore). Still running?
- Old site map pinned old Bloomington address. New pin = 314 Clifton Ave. Fresha listings disagree (4570 W 77th; 39th & 12th Ave S).
- Typos silently fixed in seed. OK?
- Review Spanish translations.
- Hours + prices seeded as placeholders. Confirm real ones.
- Holidays: Dec 25 currently bookable. Set date overrides.
