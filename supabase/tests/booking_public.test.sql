-- next_slot + get_booking_info. p_now fixed: Mon 2027-03-01 12:00 CST (min notice 24 h).

CREATE FUNCTION test.svc(p TEXT) RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
AS $$ SELECT id FROM public.services WHERE slug = p $$;

SELECT test.as_anon();
SELECT test.ok(public.next_slot(test.svc('whole-being-massage'), '2027-03-01 12:00-06') = '2027-03-02 18:00Z',
  'next slot: Tue 12:00 CST after 24 h notice');
SELECT test.ok(public.next_slot(test.svc('reiki'), '2027-03-01 12:00-06') IS NULL, 'not bookable service: null');
SELECT test.ok(public.next_slot(NULL, '2027-03-01 12:00-06') IS NULL, 'null service: null');

-- whole first 62-day window closed: finds slot in next window
RESET ROLE;
INSERT INTO public.date_overrides (day, closed) SELECT g::date, true FROM generate_series('2027-03-01'::date, '2027-05-05'::date, '1 day') g;
UPDATE public.booking_settings SET horizon_days = 120;
SELECT test.as_anon();
SELECT test.ok((public.next_slot(test.svc('whole-being-massage'), '2027-03-01 12:00-06') AT TIME ZONE 'America/Chicago')::date = '2027-05-06',
  'skips closed weeks past one 62-day window');
RESET ROLE;
UPDATE public.booking_settings SET horizon_days = 60;
SELECT test.as_anon();
SELECT test.ok(public.next_slot(test.svc('whole-being-massage'), '2027-03-01 12:00-06') IS NULL, 'nothing inside horizon: null');

-- booking disabled
RESET ROLE;
DELETE FROM public.date_overrides;
UPDATE public.booking_settings SET booking_enabled = false;
SELECT test.as_anon();
SELECT test.ok(public.next_slot(test.svc('whole-being-massage'), '2027-03-01 12:00-06') IS NULL, 'booking disabled: null');
SELECT test.ok((public.get_booking_info() ->> 'booking_enabled')::boolean = false, 'info reports disabled');
RESET ROLE;
UPDATE public.booking_settings SET booking_enabled = true;

-- info: public fields only
SELECT test.as_anon();
SELECT test.ok(public.get_booking_info() ->> 'timezone' = 'America/Chicago', 'info timezone');
SELECT test.ok((public.get_booking_info() ->> 'cancel_cutoff_minutes')::int = 1440, 'info cutoff');
SELECT test.ok(public.get_booking_info() -> 'policy' ? 'es', 'info policy localized');
SELECT test.ok((SELECT count(*) FROM jsonb_object_keys(public.get_booking_info())) = 6, 'info: exactly 6 keys');
RESET ROLE;
