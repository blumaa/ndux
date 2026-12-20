-- calendar_connections + outbox trigger.

INSERT INTO auth.users (id) VALUES ('00000000-0000-0000-0000-00000000a001'), ('00000000-0000-0000-0000-00000000b001');
INSERT INTO public.profiles (id, role) VALUES ('00000000-0000-0000-0000-00000000a001', 'admin');

CREATE FUNCTION test.svc(p TEXT) RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
AS $$ SELECT id FROM public.services WHERE slug = p $$;

SELECT test.ok((SELECT status = 'disconnected' AND provider = 'google' FROM public.calendar_connections), 'connection singleton, disconnected');
SELECT test.ok(test.rejects($$INSERT INTO public.calendar_connections (id) VALUES (2)$$), 'connection singleton enforced');
SELECT test.ok(test.rejects($$UPDATE public.calendar_connections SET status = 'weird'$$), 'status check');
SELECT test.ok(test.rejects($$INSERT INTO public.calendar_outbox (booking_id, op) VALUES (gen_random_uuid(), 'upsert')$$), 'outbox fk');

INSERT INTO public.bookings (service_id, during, buffer_before_minutes, buffer_after_minutes, client_name, client_email)
VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-03 10:00-06', '2027-03-03 11:00-06', '[)'), 0, 15, 'A', 'a@test.invalid');
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox WHERE op = 'upsert') = 1, 'insert enqueues upsert');
SELECT test.ok((SELECT attempts = 0 AND done_at IS NULL AND next_attempt_at <= now() FROM public.calendar_outbox), 'outbox row pending');

UPDATE public.bookings SET client_email = 'new@test.invalid';
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox) = 1, 'unrelated column: no enqueue');
UPDATE public.bookings SET external_event_id = 'g1';
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox) = 1, 'external_event_id write: no enqueue (no echo loop)');
UPDATE public.bookings SET client_name = 'A2';
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox WHERE op = 'upsert') = 2, 'name change enqueues upsert');
UPDATE public.bookings SET during = tstzrange('2027-03-03 12:00-06', '2027-03-03 13:00-06', '[)');
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox WHERE op = 'upsert') = 3, 'move enqueues upsert');

UPDATE public.bookings SET status = 'cancelled';
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox WHERE op = 'delete') = 1, 'cancel enqueues delete');
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox) = 4, 'cancel adds exactly one row');

-- completed: no calendar change
UPDATE public.bookings SET status = 'confirmed';
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox WHERE op = 'upsert') = 4, 'reconfirm enqueues upsert');
UPDATE public.bookings SET status = 'completed';
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox) = 5, 'completed: no enqueue');

-- sync origin suppresses echo
SELECT set_config('app.sync_origin', 'google', true);
INSERT INTO public.bookings (service_id, during, source, external_event_id, client_name, client_email)
VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-04 10:00-06', '2027-03-04 11:00-06', '[)'), 'google', 'g9', 'G', '');
UPDATE public.bookings SET during = tstzrange('2027-03-04 11:00-06', '2027-03-04 12:00-06', '[)') WHERE source = 'google';
UPDATE public.bookings SET status = 'cancelled' WHERE source = 'google';
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox) = 5, 'app.sync_origin=google: no enqueue');
SELECT set_config('app.sync_origin', '', true);
UPDATE public.bookings SET status = 'confirmed' WHERE source = 'google';
SELECT test.ok((SELECT count(*) FROM public.calendar_outbox) = 6, 'guard cleared: enqueues again');

-- RLS
SELECT test.as_anon();
SELECT test.ok(test.visible('SELECT 1 FROM public.calendar_outbox') = 0, 'anon sees no outbox');
SELECT test.ok(test.visible('SELECT 1 FROM public.calendar_connections') = 0, 'anon sees no connection');
SELECT test.as_user('00000000-0000-0000-0000-00000000b001');
SELECT test.ok(test.visible('SELECT 1 FROM public.calendar_outbox') = 0, 'non-admin sees no outbox');
SELECT test.as_user('00000000-0000-0000-0000-00000000a001');
SELECT test.ok(test.visible('SELECT 1 FROM public.calendar_outbox') = 6, 'admin reads outbox');
SELECT test.ok(test.visible('SELECT 1 FROM public.calendar_connections') = 1, 'admin reads connection');
SELECT test.ok(test.denied($$INSERT INTO public.calendar_outbox (booking_id, op) SELECT id, 'upsert' FROM public.bookings LIMIT 1$$), 'admin cannot write outbox');
SELECT test.ok(test.affected($$UPDATE public.calendar_connections SET status = 'connected'$$) = 0, 'admin cannot write connection');
SELECT test.as_service();
SELECT test.ok(test.affected($$UPDATE public.calendar_connections SET status = 'connected'$$) = 1, 'service role writes connection');
