# Backlog

## Open
- Types: `database.types.ts` generated (2026-12-20). Not wired: `createClient<Database>` gives 9 errors (generic `admin/api/resources.ts` takes table name as string; `appointments.ts` range columns typed `unknown`). Type resources by `keyof Tables`, then drop zod row types.
- Profiles row for new auth users: no trigger; admin row inserted by hand (RUNBOOK).
- Query errors: `QueryCache.onError` logs to console only. No toast/report.
- Fonts ship cyrillic/vietnamese subsets (build size only). Trim to latin + latin-ext if desired.
- `check-i18n` literal-label check not ported; parity only.
- Admin locale strings ship in public entry (~6.8 KB gz). Split namespace. Budget 174.2/175.
- MDS single module counts fully toward budget. Watch on new components.
- Sitemap: posts not included (needs edge function or build step).

## Booking / sync
- Turnstile `hostname` not checked against `SITE_ORIGIN`.
- No calendar disconnect function (revoke + clear Vault).
- Outbox drains by cron (1 min). No immediate drain / "Sync now".
- Google-side cancel: no notice to client (no email by decision).
- Recurring personal events: volume of `external_busy` rows untested at scale.
- Overlapping external claims on moved tagged event: set `needs_review` only.
- Honeypot reject returns generic error; client message mismatch.
- `calendar_id` fixed to `primary`.
- No `cancelled_by` column (source only).
- `calendar-connect` fails closed when env missing (by design; document if confusing).

## Admin / UX
- Demo mode has no admin.
- ClientPage loads full client list to find one.
- Some mutations pass `mutationFn` refs directly; unify style if touched.
- jsdom `scrollTo` not implemented noise in tests.
- Lighthouse CI not wired.
