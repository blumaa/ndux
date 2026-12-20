# Architecture

## Layers (`apps/web/src`)
- `app/`: router, providers, composition. Only place features meet.
- `features/<name>/{api,components,pages,index.ts}`: one domain each. Never import another feature.
- `api/`: cross-feature queries + `queryKeys.ts`.
- `components/`: shared UI (Icon, LangToggle). No feature imports.
- `layouts/`: page frames with slots (PublicLayout). Slots filled in `app/`.
- `lib/`: supabase client, i18n, localize.
- `tokens/`: brand palette (`brand-wildcrocus.css`) + app lengths (`layout.css`).
- `locales/`: UI chrome strings EN/ES.

## Routing (react-router data mode)
- `createBrowserRouter` at module scope (`app/router.tsx`), table in `app/routes.tsx`.
- Pages lazy per route (`lazyPage`). Module fetched during match: no Suspense fallback.
- `/` loader redirects to `/en` or `/es`. `/:lang` loader validates lang, switches i18n, sets `<html lang>` before render.
- Outer pathless route: app floor error (own `<main>`). Inner pathless route under PublicSite: page errors inside site chrome.

## Data
- Supabase Postgres SSOT. RLS: anon reads published content; admin (`profiles.role='admin'`, `is_admin()`) writes.
- TanStack Query: `staleTime 30s`, no refetch on focus. Loaders prefetch via `ensureQueryData` (step 3+).
- Media: public `media` bucket, admin write.

## CSS
- Import order in `main.tsx`: fonts, MDS tokens, brand, MDS components, layout, global. Do not sort.
- MDS semantic roles (`--mds-*`) re-pointed by brand file. App lengths `--wc-*`.

## Database (`supabase/`)
- `migrations/`: profiles/admin, content schema, read policies, write policies, media bucket, contact, seed, booking (schema, rpcs, policies), calendar sync.
- `tests/`: `_shim.sql` (Supabase roles, auth, storage stubs), `_assert.sql` (helpers), `*.test.sql`.

## Booking engine (`supabase/`)
- Zone SSOT: `booking_settings.timezone` (default America/Chicago). Hours = local wall clock; converted with `AT TIME ZONE` (DST safe). Weekday = `extract(dow)`, 0=Sun.
- Window = `date_overrides` row for local date, else `weekly_hours`. Service time inside window; buffers may leave hours but never overlap confirmed bookings, `time_off`, `external_busy`.
- Overlap guard: `bookings.blocked` (generated, includes buffers) + gist EXCLUDE where status=confirmed. Race -> 23P01 -> `slot_taken`.
- Only definer RPCs touch booking tables for clients. anon has no table access (except `booking_settings` read).
- RPCs (arg names exact):
  - `get_slots(p_service uuid, p_from date, p_to date, p_now timestamptz = now())` -> `(slot_start, slot_end)`. anon.
  - `book_slot(p_service, p_start, p_name, p_email, p_phone, p_notes, p_first_visit, p_now)` -> `(booking_id, manage_token)`. service_role only (Edge Function, after Turnstile). Token shown once; sha256 stored.
  - `get_booking_by_token(p_token, p_now)` -> `(service_name jsonb, starts_at, ends_at, status, client_name, can_cancel)`. anon.
  - `cancel_by_token(p_token, p_now)`, `reschedule_by_token(p_token, p_start, p_now)`. anon.
  - `admin_create_booking(p_service, p_start, p_name, p_email, p_phone, p_notes)` -> `(booking_id)`, `admin_move_booking(p_id, p_start)`, `admin_set_booking_status(p_id, p_status)`. authenticated + `is_admin()`.
- Error codes (message text, SQLSTATE P0001): `invalid_input`, `rate_limited`, `slot_unavailable`, `slot_taken`, `not_found`, `not_cancellable`, `too_late`, `forbidden`.
- Calendar sync: `calendar_connections` (singleton; refresh token in Vault `google_refresh_token`), `calendar_outbox` filled by trigger on bookings. Sync code sets `app.sync_origin='google'` (transaction-local) to suppress echo.

## Edge Functions (`supabase/functions`, Deno)
- `book`: Turnstile + hashed-IP rate limit, then `book_slot` with service role.
- `calendar-connect` (admin JWT) starts OAuth; `calendar-oauth-callback` stores refresh token in Vault, starts watch, redirects to `/admin/booking-settings`.
- `calendar-webhook`: verify channel token, 200 fast, run inbound sync.
- `sync-outbound` (cron 1 min): drain `calendar_outbox`, stable event id, tag `app_booking_id`.
- `sync-inbound` (cron 10 min + webhook): incremental `syncToken`; 410 = full resync. Foreign events = `external_busy`; tagged moved/deleted = booking moved/cancelled.
- `calendar-renew` (cron daily): renew watch channel.
- Cron auth: `CRON_SECRET` header; cron jobs read Vault `project_url` + `cron_secret`.
- Provider adapter `_shared/calendar/` (Google only now).

## Hosting (`apps/web/vercel.json`)
- SPA rewrite, `/assets/*` immutable, `index.html` no-cache.
- Enforcing CSP: script hash of pre-paint script, no inline style, Turnstile + Supabase hosts. Tests: `csp.test.ts`, `cacheHeaders.test.ts`.

## Demo mode
- `VITE_DEMO=1`: fixture content + local media + fake booking API. Public site only.
