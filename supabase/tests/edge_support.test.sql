-- Edge Function RPCs: rate limit, vault token, channel, inbound apply, outbox.

-- Vault stub (hosted Supabase preinstalls supabase_vault). Rolled back with the file.
DO $$
BEGIN
  IF to_regnamespace('vault') IS NULL THEN
    CREATE SCHEMA vault;
    CREATE TABLE vault.secrets (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name TEXT UNIQUE, description TEXT, secret TEXT);
    CREATE VIEW vault.decrypted_secrets AS SELECT id, name, description, secret AS decrypted_secret FROM vault.secrets;
    CREATE FUNCTION vault.create_secret(new_secret TEXT, new_name TEXT DEFAULT NULL, new_description TEXT DEFAULT '') RETURNS UUID
      LANGUAGE sql AS $f$ INSERT INTO vault.secrets (secret, name, description) VALUES (new_secret, new_name, new_description) RETURNING id $f$;
    CREATE FUNCTION vault.update_secret(secret_id UUID, new_secret TEXT DEFAULT NULL, new_name TEXT DEFAULT NULL, new_description TEXT DEFAULT NULL) RETURNS VOID
      LANGUAGE sql AS $f$ UPDATE vault.secrets SET secret = coalesce(new_secret, secret) WHERE id = secret_id $f$;
  END IF;
END $$;

CREATE FUNCTION test.svc(p TEXT) RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
AS $$ SELECT id FROM public.services WHERE slug = p $$;

-- ===== grants: service_role only =====
SELECT test.as_anon();
SELECT test.ok(test.denied($$SELECT public.rate_limit_allow('b', 'k', 60, 1)$$), 'anon: rate_limit_allow denied');
SELECT test.ok(test.denied($$SELECT public.calendar_refresh_token()$$), 'anon: refresh token denied');
SELECT test.ok(test.denied($$SELECT public.calendar_check_channel('c', 't')$$), 'anon: check_channel denied');
SELECT test.ok(test.denied($$SELECT * FROM public.outbox_claim()$$), 'anon: outbox_claim denied');
RESET ROLE;
INSERT INTO auth.users (id) VALUES ('00000000-0000-0000-0000-00000000e001');
SELECT test.as_user('00000000-0000-0000-0000-00000000e001');
SELECT test.ok(test.denied($$SELECT public.calendar_refresh_token()$$), 'authenticated: refresh token denied');
SELECT test.ok(test.denied($$SELECT public.sync_apply_inbound('primary', true, null, 't', '[]', '{}', '[]')$$), 'authenticated: sync_apply_inbound denied');
RESET ROLE;
SELECT test.ok(
  (SELECT bool_and(p.prosecdef AND p.proconfig @> ARRAY['search_path=""'])
   FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.proname IN (
     'rate_limit_allow', 'calendar_store_refresh_token', 'calendar_refresh_token', 'calendar_state',
     'calendar_connect', 'calendar_set_status', 'calendar_save_channel', 'calendar_check_channel',
     'sync_apply_inbound', 'outbox_claim', 'outbox_complete', 'outbox_fail')),
  'all edge RPCs: security definer + empty search_path');

-- ===== rate_limit_allow =====
SELECT test.as_service();
SELECT test.ok(public.rate_limit_allow('t', 'k1', 3600, 2, '2027-01-01 10:05Z'), 'rate: 1st allowed');
SELECT test.ok(public.rate_limit_allow('t', 'k1', 3600, 2, '2027-01-01 10:50Z'), 'rate: 2nd allowed');
SELECT test.ok(NOT public.rate_limit_allow('t', 'k1', 3600, 2, '2027-01-01 10:59Z'), 'rate: 3rd blocked');
SELECT test.ok(public.rate_limit_allow('t', 'k2', 3600, 2, '2027-01-01 10:59Z'), 'rate: other key independent');
SELECT test.ok(public.rate_limit_allow('t', 'k1', 3600, 2, '2027-01-01 11:00Z'), 'rate: new window resets');
SELECT test.ok(test.raises_msg($$SELECT public.rate_limit_allow('t', 'k', 0, 1)$$, 'invalid_input'), 'rate: zero window rejected');

-- ===== refresh token in vault =====
SELECT test.ok(public.calendar_refresh_token() IS NULL, 'token: none yet');
SELECT public.calendar_store_refresh_token('r1');
SELECT test.ok(public.calendar_refresh_token() = 'r1', 'token: stored');
SELECT public.calendar_store_refresh_token('r2');
SELECT test.ok(public.calendar_refresh_token() = 'r2', 'token: replaced');
RESET ROLE;
SELECT test.ok((SELECT count(*) FROM vault.secrets WHERE name = 'google_refresh_token') = 1, 'token: one vault row, upserted');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.calendar_connections WHERE row_to_json(calendar_connections)::text LIKE '%r2%'), 'token: never in calendar_connections');
SELECT test.as_service();
SELECT test.ok(test.raises_msg($$SELECT public.calendar_store_refresh_token('')$$, 'invalid_input'), 'token: empty rejected');

-- ===== connection + channel =====
SELECT public.calendar_connect('primary');
SELECT test.ok((SELECT status = 'connected' AND calendar_id = 'primary' AND sync_token IS NULL FROM public.calendar_state()), 'connect: connected, sync token cleared');
SELECT public.calendar_save_channel('ch1', 'res1', 'secret-token', '2027-01-08 00:00Z');
SELECT test.ok((SELECT channel_id = 'ch1' AND channel_resource_id = 'res1' FROM public.calendar_state()), 'channel: saved');
RESET ROLE;
SELECT test.ok((SELECT channel_token_hash = sha256('secret-token'::bytea) FROM public.calendar_connections), 'channel: token stored hashed only');
SELECT test.as_service();
SELECT test.ok(public.calendar_check_channel('ch1', 'secret-token'), 'channel: valid token accepted');
SELECT test.ok(NOT public.calendar_check_channel('ch1', 'wrong'), 'channel: wrong token rejected');
SELECT test.ok(NOT public.calendar_check_channel('ch-old', 'secret-token'), 'channel: stale channel id rejected');
SELECT test.ok(NOT public.calendar_check_channel('ch1', NULL), 'channel: null token rejected');
SELECT public.calendar_set_status('reauth_required');
SELECT test.ok(NOT public.calendar_check_channel('ch1', 'secret-token'), 'channel: rejected unless connected');
SELECT test.ok(test.rejects($$SELECT public.calendar_set_status('bogus')$$), 'status: check constraint');
SELECT public.calendar_set_status('connected');

-- ===== sync_apply_inbound =====
RESET ROLE;
-- b1: web booking, b2: will be moved, b3: target of move conflict, b4: pending local change.
INSERT INTO public.bookings (id, service_id, during, client_name, client_email) VALUES
  ('00000000-0000-4000-8000-0000000000b1', test.svc('whole-being-massage'), tstzrange('2027-03-03 10:00Z', '2027-03-03 11:00Z', '[)'), 'B1', 'b1@test.invalid'),
  ('00000000-0000-4000-8000-0000000000b2', test.svc('whole-being-massage'), tstzrange('2027-03-04 10:00Z', '2027-03-04 11:00Z', '[)'), 'B2', 'b2@test.invalid'),
  ('00000000-0000-4000-8000-0000000000b3', test.svc('whole-being-massage'), tstzrange('2027-03-05 10:00Z', '2027-03-05 11:00Z', '[)'), 'B3', 'b3@test.invalid'),
  ('00000000-0000-4000-8000-0000000000b4', test.svc('whole-being-massage'), tstzrange('2027-03-06 10:00Z', '2027-03-06 11:00Z', '[)'), 'B4', 'b4@test.invalid');
UPDATE public.calendar_outbox SET done_at = now() WHERE booking_id <> '00000000-0000-4000-8000-0000000000b4';
INSERT INTO public.external_busy (calendar_id, external_event_id, during) VALUES ('primary', 'old', tstzrange('2027-02-01 10:00Z', '2027-02-01 11:00Z'));

SELECT test.as_service();
SELECT test.ok(test.raises_msg($$SELECT public.sync_apply_inbound('other-cal', true, null, 't', '[]', '{}', '[]')$$, 'calendar_mismatch'), 'inbound: wrong calendar rejected');

CREATE TEMP TABLE r AS SELECT public.sync_apply_inbound(
  'primary', true, NULL, 'tok1',
  '[{"event_id":"e1","start":"2027-03-10T15:00:00Z","end":"2027-03-10T16:00:00Z","all_day":false},
    {"event_id":"e2","start":"2027-03-11","end":"2027-03-12","all_day":true}]',
  '{}',
  '[{"booking_id":"00000000-0000-4000-8000-0000000000b2","event_id":"000000000000400080000000000000b2","start":"2027-03-04T14:00:00Z","end":"2027-03-04T15:00:00Z"},
    {"booking_id":"00000000-0000-4000-8000-0000000000b1","event_id":"000000000000400080000000000000b1","start":"2027-03-05T10:30:00Z","end":"2027-03-05T11:30:00Z"},
    {"booking_id":"00000000-0000-4000-8000-0000000000b4","event_id":"000000000000400080000000000000b4","start":"2027-03-20T10:00:00Z","end":"2027-03-20T11:00:00Z"},
    {"booking_id":"00000000-0000-4000-8000-0000000000ff","event_id":"000000000000400080000000000000ff","start":"2027-03-20T10:00:00Z","end":"2027-03-20T11:00:00Z"}]'
) AS j;
RESET ROLE;
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.external_busy WHERE external_event_id = 'old'), 'inbound reset: old busy wiped');
SELECT test.ok((SELECT during = tstzrange('2027-03-10 15:00Z', '2027-03-10 16:00Z', '[)') FROM public.external_busy WHERE external_event_id = 'e1'), 'inbound: timed busy stored');
SELECT test.ok((SELECT during = tstzrange('2027-03-11 00:00 America/Chicago', '2027-03-12 00:00 America/Chicago', '[)') FROM public.external_busy WHERE external_event_id = 'e2'), 'inbound: all-day busy in business timezone');
SELECT test.ok((SELECT during = tstzrange('2027-03-04 14:00Z', '2027-03-04 15:00Z', '[)') AND external_event_id = '000000000000400080000000000000b2' FROM public.bookings WHERE client_name = 'B2'), 'inbound: tagged move applied + event id linked');
SELECT test.ok((SELECT during = tstzrange('2027-03-03 10:00Z', '2027-03-03 11:00Z', '[)') AND needs_review FROM public.bookings WHERE client_name = 'B1'), 'inbound: conflicting move kept + needs_review');
SELECT test.ok((SELECT during = tstzrange('2027-03-06 10:00Z', '2027-03-06 11:00Z', '[)') FROM public.bookings WHERE client_name = 'B4'), 'inbound: pending local change wins over Google');
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox WHERE done_at IS NULL) = 1, 'inbound: Google-origin writes enqueue nothing');
SELECT test.ok((SELECT sync_token = 'tok1' AND last_synced_at IS NOT NULL FROM public.calendar_connections), 'inbound: token saved');
SELECT test.ok((SELECT (j->>'moved')::int = 1 AND (j->>'conflicts')::int = 1 AND (j->>'busy_upserted')::int = 2 FROM r), 'inbound: counts returned');

-- incremental: remove busy e1, cancel b2 by event id, cancel b3 by derived id, b4 pending: not cancelled.
SELECT test.as_service();
SELECT public.sync_apply_inbound('primary', false, 'tok1', 'tok2', '[]',
  ARRAY['e1', '000000000000400080000000000000b2', '000000000000400080000000000000b3', '000000000000400080000000000000b4'], '[]');
RESET ROLE;
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.external_busy WHERE external_event_id = 'e1'), 'inbound: removed busy deleted');
SELECT test.ok(EXISTS (SELECT 1 FROM public.external_busy WHERE external_event_id = 'e2'), 'inbound: incremental keeps other busy');
SELECT test.ok((SELECT status = 'cancelled' AND cancelled_at IS NOT NULL AND source = 'web' FROM public.bookings WHERE client_name = 'B2'), 'inbound: deleted tagged event cancels booking');
SELECT test.ok((SELECT status = 'cancelled' FROM public.bookings WHERE client_name = 'B3'), 'inbound: cancel matches derived event id');
SELECT test.ok((SELECT status = 'confirmed' FROM public.bookings WHERE client_name = 'B4'), 'inbound: pending local change blocks cancel');
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox WHERE done_at IS NULL) = 1, 'inbound: cancels enqueue nothing (no echo)');
SELECT test.ok((SELECT sync_token = 'tok2' FROM public.calendar_connections), 'inbound: token advanced');

-- stale run (prev token mismatch) must not rewind token.
SELECT test.as_service();
SELECT public.sync_apply_inbound('primary', false, 'tok1', 'tok-stale', '[]', '{}', '[]');
RESET ROLE;
SELECT test.ok((SELECT sync_token = 'tok2' FROM public.calendar_connections), 'inbound: stale run keeps newer token');

-- ===== outbox =====
-- b4 has one pending row. Add second row for b4 + new booking b5.
UPDATE public.bookings SET client_name = 'B4b' WHERE client_name = 'B4';
INSERT INTO public.bookings (id, service_id, during, client_name, client_email, client_phone, notes, first_visit) VALUES
  ('00000000-0000-4000-8000-0000000000b5', test.svc('shiatsu-bodywork'), tstzrange('2027-03-07 10:00Z', '2027-03-07 11:00Z', '[)'), 'B5', 'b5@test.invalid', '555', 'hi', true);
SELECT test.as_service();
CREATE TEMP TABLE c1 AS SELECT * FROM public.outbox_claim(10, now());
SELECT test.ok((SELECT count(*) FROM c1) = 2, 'outbox: one claim row per booking');
SELECT test.ok((SELECT service_name = 'Shiatsu Bodywork' FROM c1 WHERE booking_id = '00000000-0000-4000-8000-0000000000b5'), 'outbox: service name (en) returned');
SELECT test.ok((SELECT status = 'confirmed' AND client_phone = '555' AND notes = 'hi' AND first_visit AND start_at = '2027-03-07 10:00Z' FROM c1 WHERE booking_id = '00000000-0000-4000-8000-0000000000b5'), 'outbox: booking fields returned');
SELECT test.ok((SELECT count(*) FROM public.outbox_claim(10, now())) = 0, 'outbox: leased rows not reclaimed');
SELECT test.ok((SELECT count(*) FROM public.outbox_claim(10, now() + interval '6 minutes')) = 2, 'outbox: lease expires after 5 min');

SELECT public.outbox_complete('00000000-0000-4000-8000-0000000000b5', (SELECT max_outbox_id FROM c1 WHERE booking_id = '00000000-0000-4000-8000-0000000000b5'), '000000000000400080000000000000b5');
RESET ROLE;
SELECT test.ok((SELECT external_event_id = '000000000000400080000000000000b5' FROM public.bookings WHERE client_name = 'B5'), 'outbox complete: event id stored');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.calendar_outbox WHERE booking_id = '00000000-0000-4000-8000-0000000000b5' AND done_at IS NULL), 'outbox complete: rows done');
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox WHERE done_at IS NULL) = 2, 'outbox complete: external_event_id write enqueues nothing');

-- newer row after claim survives complete.
UPDATE public.bookings SET client_name = 'B4c' WHERE client_name = 'B4b';
SELECT test.as_service();
SELECT public.outbox_complete('00000000-0000-4000-8000-0000000000b4', (SELECT max_outbox_id FROM c1 WHERE booking_id = '00000000-0000-4000-8000-0000000000b4'), NULL);
RESET ROLE;
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox WHERE booking_id = '00000000-0000-4000-8000-0000000000b4' AND done_at IS NULL) = 1, 'outbox complete: row newer than claim stays pending');
SELECT test.ok((SELECT external_event_id IS NULL FROM public.bookings WHERE client_name = 'B4c'), 'outbox complete: null event id leaves column');

-- fail: backoff 2^attempts minutes, error truncated.
SELECT test.as_service();
SELECT public.outbox_fail('00000000-0000-4000-8000-0000000000b4', 999999, repeat('x', 900), '2027-01-01 00:00Z');
RESET ROLE;
SELECT test.ok((SELECT attempts = 1 AND length(last_error) = 500 AND next_attempt_at = '2027-01-01 00:02Z' FROM public.calendar_outbox WHERE booking_id = '00000000-0000-4000-8000-0000000000b4' AND done_at IS NULL), 'outbox fail: attempts+1, 2 min backoff, error capped');
UPDATE public.calendar_outbox SET attempts = 20 WHERE booking_id = '00000000-0000-4000-8000-0000000000b4' AND done_at IS NULL;
SELECT test.as_service();
SELECT public.outbox_fail('00000000-0000-4000-8000-0000000000b4', 999999, 'e', '2027-01-01 00:00Z');
RESET ROLE;
SELECT test.ok((SELECT next_attempt_at = '2027-01-01 06:00Z' FROM public.calendar_outbox WHERE booking_id = '00000000-0000-4000-8000-0000000000b4' AND done_at IS NULL), 'outbox fail: backoff capped at 6h');
