-- Cron plumbing. pg_cron/pg_net absent locally: migration skips install; stubs here record calls.

DO $$
BEGIN
  IF to_regnamespace('vault') IS NULL THEN
    CREATE SCHEMA vault;
    CREATE TABLE vault.secrets (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name TEXT UNIQUE, secret TEXT);
    CREATE VIEW vault.decrypted_secrets AS SELECT id, name, secret AS decrypted_secret FROM vault.secrets;
  END IF;
  IF to_regnamespace('net') IS NULL THEN
    CREATE SCHEMA net;
    CREATE TABLE net.calls (id BIGSERIAL PRIMARY KEY, url TEXT, body JSONB, headers JSONB, timeout_milliseconds INT);
    CREATE FUNCTION net.http_post(url TEXT, body JSONB DEFAULT '{}', params JSONB DEFAULT '{}',
      headers JSONB DEFAULT '{}', timeout_milliseconds INT DEFAULT 2000) RETURNS BIGINT
      LANGUAGE sql AS $f$ INSERT INTO net.calls (url, body, headers, timeout_milliseconds) VALUES (url, body, headers, timeout_milliseconds) RETURNING id $f$;
  END IF;
  IF to_regnamespace('cron') IS NULL THEN
    CREATE SCHEMA cron;
  END IF;
  IF to_regclass('cron.stub_jobs') IS NULL THEN
    CREATE TABLE cron.stub_jobs (name TEXT PRIMARY KEY, schedule TEXT, command TEXT);
  END IF;
END $$;
-- Stub always replaces schedule (machine may carry a non-standard pg_cron).
CREATE OR REPLACE FUNCTION cron.schedule(job_name TEXT, schedule TEXT, command TEXT) RETURNS BIGINT
LANGUAGE sql AS $f$
  INSERT INTO cron.stub_jobs VALUES (job_name, schedule, command)
  ON CONFLICT (name) DO UPDATE SET schedule = excluded.schedule, command = excluded.command
  RETURNING 1::bigint
$f$;

-- ===== not callable from API roles =====
SELECT test.as_anon();
SELECT test.ok(test.denied($$SELECT public.calendar_cron_tick('inbound')$$), 'anon: cron tick denied');
SELECT test.as_service();
SELECT test.ok(test.denied($$SELECT public.calendar_cron_tick('inbound')$$), 'service_role: cron tick denied (db-internal only)');
SELECT test.ok(test.denied($$SELECT public._invoke_edge_function('book')$$), 'service_role: invoke denied');
RESET ROLE;

-- ===== missing vault config: no request, notice only =====
SELECT test.ok(public._invoke_edge_function('sync-inbound') IS NULL, 'invoke: no project_url = skipped');
SELECT test.ok((SELECT count(*) FROM net.calls) = 0, 'invoke: nothing queued without config');

INSERT INTO vault.secrets (name, secret) VALUES ('project_url', 'https://p.supabase.co'), ('cron_secret', 'cs-123');

-- ===== gating =====
SELECT test.ok(public.calendar_cron_tick('inbound') IS NULL, 'tick: disconnected = no call');
UPDATE public.calendar_connections SET status = 'connected', calendar_id = 'primary';
SELECT test.ok(public.calendar_cron_tick('outbound') IS NULL, 'tick outbound: empty outbox = no call');

SELECT test.ok(public.calendar_cron_tick('inbound') IS NOT NULL, 'tick inbound: connected = call');
SELECT test.ok((SELECT url = 'https://p.supabase.co/functions/v1/sync-inbound'
  AND headers->>'x-cron-secret' = 'cs-123' AND headers->>'Content-Type' = 'application/json'
  AND timeout_milliseconds >= 30000 FROM net.calls ORDER BY id DESC LIMIT 1), 'invoke: url + cron secret header + timeout');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM net.calls WHERE headers ? 'apikey' OR headers ? 'Authorization'), 'invoke: no API key in queued request');

INSERT INTO public.bookings (service_id, during, client_name, client_email)
SELECT id, tstzrange('2027-04-01 10:00Z', '2027-04-01 11:00Z', '[)'), 'C', 'c@test.invalid' FROM public.services WHERE slug = 'whole-being-massage';
SELECT test.ok(public.calendar_cron_tick('outbound') IS NOT NULL, 'tick outbound: due row = call');
SELECT test.ok((SELECT url LIKE '%/sync-outbound' FROM net.calls ORDER BY id DESC LIMIT 1), 'tick outbound: hits sync-outbound');
UPDATE public.calendar_outbox SET next_attempt_at = now() + interval '1 hour';
SELECT test.ok(public.calendar_cron_tick('outbound') IS NULL, 'tick outbound: only future rows = no call');

SELECT test.ok(public.calendar_cron_tick('renew') IS NOT NULL, 'tick renew: call');
SELECT test.ok((SELECT url LIKE '%/calendar-renew' FROM net.calls ORDER BY id DESC LIMIT 1), 'tick renew: hits calendar-renew');
SELECT test.ok(test.raises_msg($$SELECT public.calendar_cron_tick('bogus')$$, 'invalid_input'), 'tick: unknown job rejected');

-- ===== prune =====
INSERT INTO public.rate_limits (bucket, key_hash, window_start, count) VALUES
  ('b', 'old', now() - interval '3 days', 1), ('b', 'new', now() - interval '1 hour', 1);
SELECT public.calendar_cron_tick('prune');
SELECT test.ok((SELECT array_agg(key_hash) FROM public.rate_limits WHERE bucket = 'b') = ARRAY['new'], 'prune: rate_limits older than 2 days removed');

-- ===== install =====
SELECT public.calendar_cron_install();
SELECT test.ok((SELECT count(*) FROM cron.stub_jobs) = 4, 'install: 4 jobs');
SELECT test.ok((SELECT schedule = '* * * * *' AND command LIKE '%calendar_cron_tick(''outbound'')%' FROM cron.stub_jobs WHERE name = 'calendar-outbound'), 'install: outbound every minute');
SELECT test.ok((SELECT schedule = '*/10 * * * *' FROM cron.stub_jobs WHERE name = 'calendar-inbound'), 'install: inbound every 10 min');
SELECT test.ok((SELECT command LIKE '%''renew''%' FROM cron.stub_jobs WHERE name = 'calendar-renew'), 'install: daily renew');
SELECT test.ok((SELECT command LIKE '%''prune''%' FROM cron.stub_jobs WHERE name = 'rate-limit-prune'), 'install: daily prune');
SELECT public.calendar_cron_install();
SELECT test.ok((SELECT count(*) FROM cron.stub_jobs) = 4, 'install: idempotent (same names)');
