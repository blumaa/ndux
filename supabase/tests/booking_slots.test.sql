-- get_slots: hours, overrides, blockers, notice, horizon, step, DST. Zone America/Chicago.
-- Mon 2027-03-01 = p_now. CST until 03-14 02:00, then CDT. CDT ends 2027-11-07 02:00.

CREATE FUNCTION test.svc(p TEXT) RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
AS $$ SELECT id FROM public.services WHERE slug = p $$;

CREATE FUNCTION test.cnt(d1 DATE, d2 DATE, n TIMESTAMPTZ DEFAULT '2027-03-01 12:00-06', s TEXT DEFAULT 'whole-being-massage')
RETURNS BIGINT LANGUAGE sql AS $$ SELECT count(*) FROM public.get_slots(test.svc(s), d1, d2, n) $$;

CREATE FUNCTION test.first_slot(d1 DATE, d2 DATE, n TIMESTAMPTZ DEFAULT '2027-03-01 12:00-06')
RETURNS TIMESTAMPTZ LANGUAGE sql AS $$ SELECT min(slot_start) FROM public.get_slots(test.svc('whole-being-massage'), d1, d2, n) $$;

CREATE FUNCTION test.last_end(d1 DATE, d2 DATE, n TIMESTAMPTZ DEFAULT '2027-03-01 12:00-06')
RETURNS TIMESTAMPTZ LANGUAGE sql AS $$ SELECT max(slot_end) FROM public.get_slots(test.svc('whole-being-massage'), d1, d2, n) $$;

SELECT test.as_anon();

-- weekly hours: Tue-Fri 10-18, Sat 10-14; 60 min service, step 15
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03', '2027-03-01 12:00-06') = 29, 'Wed 10-18: 29 slots (last start 17:00)');
SELECT test.ok(test.first_slot('2027-03-03', '2027-03-03') = '2027-03-03 16:00Z', 'Wed first slot 10:00 CST = 16:00Z');
SELECT test.ok(test.last_end('2027-03-03', '2027-03-03') = '2027-03-04 00:00Z', 'Wed last slot ends 18:00 CST');
SELECT test.ok(test.cnt('2027-03-06', '2027-03-06') = 13, 'Sat 10-14: 13 slots');
SELECT test.ok(test.cnt('2027-03-07', '2027-03-08') = 0, 'Sun+Mon closed');
SELECT test.ok(test.cnt('2027-03-03', '2027-03-04') = 58, 'range spans two days');

-- min notice: now Mon 12:00 CST, Tue first slot >= Tue 12:00 CST
SELECT test.ok(test.first_slot('2027-03-02', '2027-03-02') = '2027-03-02 18:00Z', 'min notice pushes Tue to 12:00');
SELECT test.ok(test.cnt('2027-03-02', '2027-03-02') = 21, 'Tue 12:00-17:00 starts: 21');
-- past dates clamp to p_now date
SELECT test.ok(test.cnt('2027-02-01', '2027-03-02') = 21, 'past from-date clamped');

-- step
RESET ROLE;
UPDATE public.booking_settings SET slot_step_minutes = 30;
SELECT test.as_anon();
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03') = 15, 'step 30: 15 slots');
RESET ROLE;
UPDATE public.booking_settings SET slot_step_minutes = 15;

-- horizon: 5 days from Mon 12:00 CST = Sat 12:00 CST
UPDATE public.booking_settings SET horizon_days = 5;
SELECT test.as_anon();
SELECT test.ok(test.cnt('2027-03-06', '2027-03-10') = 8, 'horizon cuts Sat at 12:00, later days empty');
RESET ROLE;
UPDATE public.booking_settings SET horizon_days = 365;
SELECT test.as_anon();
SELECT test.ok((SELECT max(slot_start AT TIME ZONE 'America/Chicago')::date FROM public.get_slots(test.svc('whole-being-massage'), '2027-03-01', '2027-12-31', '2027-03-01 12:00-06')) = '2027-05-01', 'span clamped to 62 days');
RESET ROLE;
UPDATE public.booking_settings SET horizon_days = 60;

-- overrides
INSERT INTO public.date_overrides (day, closed) VALUES ('2027-03-03', true);
INSERT INTO public.date_overrides (day, closed, start_time, end_time) VALUES ('2027-03-04', false, '12:00', '14:00');
SELECT test.as_anon();
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03') = 0, 'closed override: 0 slots');
SELECT test.ok(test.cnt('2027-03-04', '2027-03-04') = 5, 'custom override 12-14: 5 slots');
SELECT test.ok(test.first_slot('2027-03-04', '2027-03-04') = '2027-03-04 18:00Z', 'override first slot 12:00 CST');
SELECT test.ok(test.cnt('2027-03-05', '2027-03-05') = 29, 'other days unaffected');
-- opens normally-closed day
RESET ROLE;
INSERT INTO public.date_overrides (day, closed, start_time, end_time) VALUES ('2027-03-08', false, '09:00', '10:00');
SELECT test.as_anon();
SELECT test.ok(test.cnt('2027-03-08', '2027-03-08') = 1, 'override opens a closed day');
RESET ROLE;
DELETE FROM public.date_overrides;

-- time off [Wed 12:00-13:00 CST): blocked slots start 11:00..12:45
INSERT INTO public.time_off (during) VALUES (tstzrange('2027-03-03 12:00-06', '2027-03-03 13:00-06', '[)'));
SELECT test.as_anon();
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03') = 21, 'time off removes 8 slots (buffer counted)');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.get_slots(test.svc('whole-being-massage'), '2027-03-03', '2027-03-03', '2027-03-01 12:00-06') WHERE slot_start = '2027-03-03 18:00Z'), 'no slot inside time off');
SELECT test.ok(EXISTS (SELECT 1 FROM public.get_slots(test.svc('whole-being-massage'), '2027-03-03', '2027-03-03', '2027-03-01 12:00-06') WHERE slot_start = '2027-03-03 16:45Z'), 'slot ending before time off stays');
SELECT test.ok(EXISTS (SELECT 1 FROM public.get_slots(test.svc('whole-being-massage'), '2027-03-03', '2027-03-03', '2027-03-01 12:00-06') WHERE slot_start = '2027-03-03 19:00Z'), 'slot starting at time off end stays');
RESET ROLE;
DELETE FROM public.time_off;

-- external busy on Thu
INSERT INTO public.external_busy (calendar_id, external_event_id, during)
VALUES ('cal', 'e1', tstzrange('2027-03-04 12:00-06', '2027-03-04 13:00-06', '[)'));
SELECT test.as_anon();
SELECT test.ok(test.cnt('2027-03-04', '2027-03-04') = 21, 'external busy removes slots');
RESET ROLE;
DELETE FROM public.external_busy;

-- bookings: confirmed blocks (incl. 15m after buffer); cancelled frees
INSERT INTO public.bookings (service_id, during, buffer_before_minutes, buffer_after_minutes, client_name, client_email)
VALUES (test.svc('whole-being-massage'), tstzrange('2027-03-05 12:00-06', '2027-03-05 13:00-06', '[)'), 0, 15, 'A', 'a@test.invalid');
SELECT test.as_anon();
SELECT test.ok(test.cnt('2027-03-05', '2027-03-05') = 20, 'confirmed booking removes 9 slots');
RESET ROLE;
UPDATE public.bookings SET status = 'cancelled';
SELECT test.as_anon();
SELECT test.ok(test.cnt('2027-03-05', '2027-03-05') = 29, 'cancelled booking frees slots');
RESET ROLE;

-- service eligibility
UPDATE public.services SET bookable = false WHERE slug = 'whole-being-massage';
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03') = 0, 'not bookable: 0');
UPDATE public.services SET bookable = true, active = false WHERE slug = 'whole-being-massage';
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03') = 0, 'inactive: 0');
UPDATE public.services SET active = true WHERE slug = 'whole-being-massage';
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03', '2027-03-01 12:00-06', 'reiki') = 0, 'no duration: 0');
UPDATE public.booking_settings SET booking_enabled = false;
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03') = 0, 'booking disabled: 0');
UPDATE public.booking_settings SET booking_enabled = true;
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03') = 29, 'enabled again: 29');
SELECT test.ok(test.cnt('2027-03-03', '2027-03-03') = 29 AND (SELECT count(*) FROM public.get_slots(NULL, '2027-03-03', '2027-03-03')) = 0, 'null service: 0');

-- DST spring forward: Sun 2027-03-14, 02:00 CST -> 03:00 CDT
INSERT INTO public.date_overrides (day, closed, start_time, end_time) VALUES ('2027-03-14', false, '10:00', '12:00');
SELECT test.ok(test.first_slot('2027-03-14', '2027-03-14') = '2027-03-14 15:00Z', 'spring fwd: 10:00 CDT = 15:00Z');
SELECT test.ok(test.cnt('2027-03-14', '2027-03-14') = 5, 'spring fwd 10-12: 5 slots');
UPDATE public.date_overrides SET start_time = '00:00', end_time = '04:00';
SELECT test.ok(test.first_slot('2027-03-14', '2027-03-14') = '2027-03-14 06:00Z', 'spring fwd: 00:00 CST = 06:00Z');
SELECT test.ok(test.last_end('2027-03-14', '2027-03-14') = '2027-03-14 09:00Z', 'spring fwd: 04:00 CDT = 09:00Z (3h day)');
SELECT test.ok(test.cnt('2027-03-14', '2027-03-14') = 9, 'spring fwd 00-04: 9 slots, no phantom hour');
DELETE FROM public.date_overrides;

-- DST fall back: Sun 2027-11-07, 02:00 CDT -> 01:00 CST
INSERT INTO public.date_overrides (day, closed, start_time, end_time) VALUES ('2027-11-07', false, '10:00', '12:00');
SELECT test.ok(test.first_slot('2027-11-07', '2027-11-07', '2027-10-20 12:00-05') = '2027-11-07 16:00Z', 'fall back: 10:00 CST = 16:00Z');
UPDATE public.date_overrides SET start_time = '00:00', end_time = '04:00';
SELECT test.ok(test.first_slot('2027-11-07', '2027-11-07', '2027-10-20 12:00-05') = '2027-11-07 05:00Z', 'fall back: 00:00 CDT = 05:00Z');
SELECT test.ok(test.last_end('2027-11-07', '2027-11-07', '2027-10-20 12:00-05') = '2027-11-07 10:00Z', 'fall back: 04:00 CST = 10:00Z (5h day)');
SELECT test.ok(test.cnt('2027-11-07', '2027-11-07', '2027-10-20 12:00-05') = 17, 'fall back 00-04: 17 slots');
