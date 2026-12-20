-- Booking schema: constraints, exclusion, seed, RLS.

INSERT INTO auth.users (id) VALUES ('00000000-0000-0000-0000-00000000a001'), ('00000000-0000-0000-0000-00000000b001');
INSERT INTO public.profiles (id, role) VALUES ('00000000-0000-0000-0000-00000000a001', 'admin');

CREATE FUNCTION test.svc(p TEXT) RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
AS $$ SELECT id FROM public.services WHERE slug = p $$;

-- seed + defaults
SELECT test.ok((SELECT timezone FROM public.booking_settings) = 'America/Chicago', 'settings tz default');
SELECT test.ok((SELECT min_notice_minutes = 1440 AND horizon_days = 60 AND slot_step_minutes = 15
                  AND cancel_cutoff_minutes = 1440 AND booking_enabled FROM public.booking_settings), 'settings defaults');
SELECT test.ok((SELECT policy ->> 'es' IS NOT NULL FROM public.booking_settings), 'policy seeded EN+ES');
SELECT test.ok(test.rejects($$INSERT INTO public.booking_settings (id) VALUES (2)$$), 'settings singleton');
SELECT test.ok(test.rejects($$UPDATE public.booking_settings SET timezone = 'Mars/Base'$$), 'settings rejects bad tz');
SELECT test.ok((SELECT count(*) FROM public.services WHERE bookable) = 3, 'three services bookable');
SELECT test.ok((SELECT duration_minutes FROM public.services WHERE slug = 'whole-being-massage') = 60, 'massage 60 min');
SELECT test.ok((SELECT buffer_after_minutes FROM public.services WHERE slug = 'reiki') = 15 AND NOT (SELECT bookable FROM public.services WHERE slug = 'reiki'), 'reiki not bookable, buffer default');
SELECT test.ok(test.rejects($$UPDATE public.services SET duration_minutes = NULL WHERE slug = 'whole-being-massage'$$), 'bookable needs duration');
SELECT test.ok((SELECT count(*) FROM public.weekly_hours) = 5, 'weekly hours seeded');
SELECT test.ok(test.rejects($$INSERT INTO public.weekly_hours (weekday, start_time, end_time) VALUES (1, '10:00', '09:00')$$), 'hours end > start');
SELECT test.ok(test.rejects($$INSERT INTO public.weekly_hours (weekday, start_time, end_time) VALUES (7, '10:00', '11:00')$$), 'weekday 0-6');
SELECT test.ok(test.rejects($$INSERT INTO public.date_overrides (day, closed) VALUES ('2027-03-01', false)$$), 'open override needs times');
SELECT test.ok(test.allowed($$INSERT INTO public.date_overrides (day, closed) VALUES ('2027-03-01', true)$$), 'closed override ok');

-- exclusion constraint, as service role
SELECT test.as_service();
INSERT INTO public.bookings (service_id, during, buffer_before_minutes, buffer_after_minutes, client_name, client_email)
VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-03 10:00-06', '2027-03-03 11:00-06', '[)'), 0, 15, 'A', 'a@test.invalid');

SELECT test.ok((SELECT upper(blocked) FROM public.bookings) = '2027-03-03 11:15-06'::timestamptz, 'blocked adds after buffer');
SELECT test.ok(test.raises($$INSERT INTO public.bookings (service_id, during, buffer_before_minutes, buffer_after_minutes, client_name, client_email)
  VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-03 10:30-06', '2027-03-03 11:30-06', '[)'), 0, 0, 'B', 'b@test.invalid')$$, '23P01'), 'overlap -> 23P01');
SELECT test.ok(test.raises($$INSERT INTO public.bookings (service_id, during, buffer_before_minutes, buffer_after_minutes, client_name, client_email)
  VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-03 11:10-06', '2027-03-03 12:00-06', '[)'), 0, 0, 'B', 'b@test.invalid')$$, '23P01'), 'after-buffer overlap -> 23P01');
SELECT test.ok(test.raises($$INSERT INTO public.bookings (service_id, during, buffer_before_minutes, buffer_after_minutes, client_name, client_email)
  VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-03 11:20-06', '2027-03-03 12:00-06', '[)'), 10, 0, 'B', 'b@test.invalid')$$, '23P01'), 'before-buffer overlap -> 23P01');
SELECT test.ok(test.allowed($$INSERT INTO public.bookings (service_id, during, buffer_before_minutes, buffer_after_minutes, client_name, client_email)
  VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-03 11:15-06', '2027-03-03 12:00-06', '[)'), 0, 0, 'B', 'b@test.invalid')$$), 'exact adjacency ok');
SELECT test.ok(test.rejects($$INSERT INTO public.bookings (service_id, during, status, client_name, client_email)
  VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-05 10:00-06', '2027-03-05 11:00-06', '[)'), 'bogus', 'B', 'b@test.invalid')$$), 'status check');
SELECT test.ok(test.rejects($$INSERT INTO public.bookings (service_id, during, source, client_name, client_email)
  VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-05 10:00-06', '2027-03-05 11:00-06', '[)'), 'fax', 'B', 'b@test.invalid')$$), 'source check');

RESET ROLE;
UPDATE public.bookings SET status = 'cancelled' WHERE client_name = 'A';
SELECT test.as_service();
SELECT test.ok(test.allowed($$INSERT INTO public.bookings (service_id, during, buffer_before_minutes, buffer_after_minutes, client_name, client_email)
  VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-03 10:00-06', '2027-03-03 11:00-06', '[)'), 0, 15, 'C', 'c@test.invalid')$$), 'cancelled frees slot');

-- external_busy unique
RESET ROLE;
INSERT INTO public.external_busy (calendar_id, external_event_id, during) VALUES ('cal', 'e1', tstzrange('2027-03-03 10:00-06', '2027-03-03 11:00-06', '[)'));
SELECT test.ok(test.rejects($$INSERT INTO public.external_busy (calendar_id, external_event_id, during) VALUES ('cal', 'e1', tstzrange('2027-03-04 10:00-06', '2027-03-04 11:00-06', '[)'))$$), 'busy unique per calendar+event');

-- RLS
SELECT test.ok((SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname = 'public' AND c.relname IN ('booking_settings','weekly_hours','date_overrides','time_off','bookings','external_busy','rate_limits')
                  AND c.relrowsecurity) = 7, 'RLS on all booking tables');

SELECT test.as_anon();
SELECT test.ok(test.visible('SELECT 1 FROM public.bookings') = 0, 'anon sees no bookings');
SELECT test.ok(test.denied($$INSERT INTO public.bookings (service_id, during, client_name, client_email)
  VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-09 10:00-06', '2027-03-09 11:00-06', '[)'), 'x', 'x@test.invalid')$$), 'anon cannot insert booking');
SELECT test.ok(test.visible('SELECT 1 FROM public.weekly_hours') = 0, 'anon sees no weekly_hours');
SELECT test.ok(test.visible('SELECT 1 FROM public.external_busy') = 0, 'anon sees no external_busy');
SELECT test.ok(test.visible('SELECT 1 FROM public.rate_limits') = 0, 'anon sees no rate_limits');
SELECT test.ok(test.visible('SELECT 1 FROM public.booking_settings') = 1, 'anon reads booking_settings');
SELECT test.ok(test.affected($$UPDATE public.booking_settings SET horizon_days = 1$$) = 0, 'anon cannot update settings');

SELECT test.as_user('00000000-0000-0000-0000-00000000b001');
SELECT test.ok(test.visible('SELECT 1 FROM public.bookings') = 0, 'non-admin sees no bookings');
SELECT test.ok(test.affected($$UPDATE public.booking_settings SET horizon_days = 1$$) = 0, 'non-admin cannot update settings');

SELECT test.as_user('00000000-0000-0000-0000-00000000a001');
SELECT test.ok(test.visible('SELECT 1 FROM public.bookings') = 3, 'admin reads bookings');
SELECT test.ok(test.visible('SELECT 1 FROM public.external_busy') = 1, 'admin reads external_busy');
SELECT test.ok(test.affected($$UPDATE public.booking_settings SET horizon_days = 90$$) = 1, 'admin updates settings');
SELECT test.ok(test.allowed($$INSERT INTO public.time_off (during, note) VALUES (tstzrange('2027-04-01 00:00-05', '2027-04-08 00:00-05', '[)'), 'trip')$$), 'admin adds time off');
SELECT test.ok(test.affected($$DELETE FROM public.weekly_hours WHERE weekday = 6$$) = 1, 'admin edits weekly hours');
SELECT test.ok(test.denied($$INSERT INTO public.external_busy (calendar_id, external_event_id, during) VALUES ('c', 'z', tstzrange('2027-03-04 10:00-06', '2027-03-04 11:00-06', '[)'))$$), 'admin cannot write external_busy');
