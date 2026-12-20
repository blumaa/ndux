-- Admin appointments: client_key, admin_clients, client_notes, admin_calendar_status.

INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.invalid'),
  ('00000000-0000-0000-0000-00000000b001', 'user@test.invalid');
INSERT INTO public.profiles (id, role) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'admin'),
  ('00000000-0000-0000-0000-00000000b001', 'member');

CREATE FUNCTION test.svc(p TEXT) RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
AS $$ SELECT id FROM public.services WHERE slug = p $$;

DELETE FROM public.bookings;
INSERT INTO public.bookings (service_id, during, status, client_name, client_email, client_phone) VALUES
  (test.svc('whole-being-massage'), '[2027-01-05 16:00Z, 2027-01-05 17:00Z)', 'completed', 'Ana Old', 'ana@test.invalid', ''),
  (test.svc('whole-being-massage'), '[2027-02-05 16:00Z, 2027-02-05 17:00Z)', 'no_show', 'Ana', 'ana@test.invalid', ''),
  (test.svc('whole-being-massage'), '[2027-04-05 16:00Z, 2027-04-05 17:00Z)', 'confirmed', 'Ana Ruiz', 'ana@test.invalid', '612-555-0100'),
  (test.svc('shiatsu-bodywork'),    '[2027-01-10 16:00Z, 2027-01-10 17:00Z)', 'completed', 'Bo', '', '(612) 555-0199'),
  (test.svc('shiatsu-bodywork'),    '[2027-01-12 16:00Z, 2027-01-12 17:00Z)', 'cancelled', 'Bo', '', '612.555.0199'),
  (test.svc('shiatsu-bodywork'),    '[2027-01-14 16:00Z, 2027-01-14 17:00Z)', 'completed', 'Walk In', '', '');

-- client_key: email wins, else phone digits, else name
SELECT test.ok((SELECT count(DISTINCT client_key) FROM public.bookings) = 3, 'three clients from six bookings');
SELECT test.ok((SELECT client_key FROM public.bookings WHERE client_name = 'Ana Ruiz') = 'e:ana@test.invalid', 'email key');
SELECT test.ok((SELECT DISTINCT client_key FROM public.bookings WHERE client_name = 'Bo') = 'p:6125550199', 'phone digits key');
SELECT test.ok((SELECT client_key FROM public.bookings WHERE client_name = 'Walk In') = 'n:walk in', 'name key');

-- admin_clients
SELECT test.as_anon();
SELECT test.ok(test.rejects($$SELECT * FROM public.admin_clients('2027-03-01Z')$$), 'anon refused clients');
SELECT test.as_user('00000000-0000-0000-0000-00000000b001');
SELECT test.ok(test.rejects($$SELECT * FROM public.admin_clients('2027-03-01Z')$$), 'member refused clients');

SELECT test.as_user('00000000-0000-0000-0000-00000000a001');
SELECT test.ok((SELECT count(*) FROM public.admin_clients('2027-03-01Z')) = 3, 'admin sees 3 clients');
SELECT test.ok((SELECT name FROM public.admin_clients('2027-03-01Z') WHERE client_key = 'e:ana@test.invalid') = 'Ana Ruiz',
  'name from latest booking');
SELECT test.ok((SELECT phone FROM public.admin_clients('2027-03-01Z') WHERE client_key = 'e:ana@test.invalid') = '612-555-0100',
  'latest non-empty phone');
SELECT test.ok((SELECT visits FROM public.admin_clients('2027-03-01Z') WHERE client_key = 'e:ana@test.invalid') = 1, 'visits = completed');
SELECT test.ok((SELECT no_shows FROM public.admin_clients('2027-03-01Z') WHERE client_key = 'e:ana@test.invalid') = 1, 'no-shows counted');
SELECT test.ok((SELECT next_visit FROM public.admin_clients('2027-03-01Z') WHERE client_key = 'e:ana@test.invalid') = '2027-04-05 16:00Z',
  'next confirmed visit after now');
SELECT test.ok((SELECT last_visit FROM public.admin_clients('2027-03-01Z') WHERE client_key = 'p:6125550199') = '2027-01-10 16:00Z',
  'last visit ignores cancelled');
SELECT test.ok((SELECT bookings FROM public.admin_clients('2027-03-01Z') WHERE client_key = 'p:6125550199') = 2, 'bookings counts all');

-- client_notes: admin only, shows in admin_clients
INSERT INTO public.client_notes (client_key, note) VALUES ('e:ana@test.invalid', 'prefers firm pressure');
SELECT test.ok((SELECT note FROM public.admin_clients('2027-03-01Z') WHERE client_key = 'e:ana@test.invalid') = 'prefers firm pressure',
  'note joined');
SELECT test.ok((SELECT note FROM public.admin_clients('2027-03-01Z') WHERE client_key = 'n:walk in') = '', 'no note: empty');

SELECT test.as_anon();
SELECT test.ok(test.visible($$SELECT * FROM public.client_notes$$) = 0, 'anon cannot read notes');
SELECT test.ok(test.denied($$INSERT INTO public.client_notes (client_key, note) VALUES ('x', 'y')$$), 'anon cannot write notes');
SELECT test.as_user('00000000-0000-0000-0000-00000000b001');
SELECT test.ok(test.visible($$SELECT * FROM public.client_notes$$) = 0, 'member cannot read notes');

-- admin_calendar_status: no secrets, outbox counts
RESET ROLE;
DELETE FROM public.calendar_outbox; -- booking insert trigger enqueued rows
INSERT INTO public.calendar_outbox (booking_id, op, attempts, last_error)
  SELECT id, 'upsert', 0, NULL FROM public.bookings WHERE client_name = 'Ana Ruiz';
INSERT INTO public.calendar_outbox (booking_id, op, attempts, last_error)
  SELECT id, 'upsert', 3, 'boom' FROM public.bookings WHERE client_name = 'Walk In';
INSERT INTO public.calendar_outbox (booking_id, op, attempts, done_at)
  SELECT id, 'upsert', 1, now() FROM public.bookings WHERE client_name = 'Ana Old';
UPDATE public.bookings SET needs_review = true WHERE client_name = 'Ana Ruiz';

SELECT test.as_anon();
SELECT test.ok(test.rejects($$SELECT * FROM public.admin_calendar_status()$$), 'anon refused status');
SELECT test.as_user('00000000-0000-0000-0000-00000000b001');
SELECT test.ok(test.rejects($$SELECT * FROM public.admin_calendar_status()$$), 'member refused status');

SELECT test.as_user('00000000-0000-0000-0000-00000000a001');
SELECT test.ok((SELECT status FROM public.admin_calendar_status()) = 'disconnected', 'status reported');
SELECT test.ok((SELECT pending FROM public.admin_calendar_status()) = 2, 'pending = not done');
SELECT test.ok((SELECT failing FROM public.admin_calendar_status()) = 1, 'failing = has error, not done');
SELECT test.ok((SELECT needs_review FROM public.admin_calendar_status()) = 1, 'needs_review count');
SELECT test.ok(NOT EXISTS (
    SELECT 1 FROM information_schema.parameters p JOIN information_schema.routines r USING (specific_name)
    WHERE r.routine_schema = 'public' AND r.routine_name = 'admin_calendar_status'
      AND p.parameter_mode = 'OUT' AND p.parameter_name ~ 'token')
  AND EXISTS (
    SELECT 1 FROM information_schema.parameters p JOIN information_schema.routines r USING (specific_name)
    WHERE r.routine_schema = 'public' AND r.routine_name = 'admin_calendar_status' AND p.parameter_name = 'pending'),
  'no token columns in status');
RESET ROLE;
