-- book_slot, token RPCs, admin RPCs. p_now fixed: Mon 2027-03-01 12:00 CST.

INSERT INTO auth.users (id) VALUES ('00000000-0000-0000-0000-00000000a001'), ('00000000-0000-0000-0000-00000000b001');
INSERT INTO public.profiles (id, role) VALUES ('00000000-0000-0000-0000-00000000a001', 'admin');

CREATE FUNCTION test.svc(p TEXT) RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
AS $$ SELECT id FROM public.services WHERE slug = p $$;

CREATE TABLE test.tok (k TEXT PRIMARY KEY, v TEXT);
GRANT ALL ON test.tok TO PUBLIC;

-- stmt builder: book at start s for email e
CREATE FUNCTION test.book(s TIMESTAMPTZ, e TEXT DEFAULT 'ann@test.invalid') RETURNS TEXT LANGUAGE sql AS $$
  SELECT format($f$SELECT * FROM public.book_slot(test.svc('whole-being-massage'), %L, 'Ann', %L, '555-0100', 'hi', true, '2027-03-01 12:00-06')$f$, s, e)
$$;
CREATE FUNCTION test.tk(k TEXT) RETURNS TEXT LANGUAGE sql AS $$ SELECT v FROM test.tok WHERE test.tok.k = $1 $$;

-- grants
SELECT test.as_anon();
SELECT test.ok(test.denied(test.book('2027-03-03 10:00-06')), 'anon cannot execute book_slot');
SELECT test.as_user('00000000-0000-0000-0000-00000000b001');
SELECT test.ok(test.denied(test.book('2027-03-03 10:00-06')), 'authenticated cannot execute book_slot');
SELECT test.ok(test.denied($$SELECT public._slots(test.svc('whole-being-massage'), '2027-03-03', '2027-03-03', now(), NULL, true)$$), 'internal _slots not exposed');

-- happy path
SELECT test.as_service();
INSERT INTO test.tok SELECT 'a', manage_token FROM public.book_slot(test.svc('whole-being-massage'), '2027-03-03 10:00-06', 'Ann', 'Ann@Test.invalid', '555-0100', 'hi', true, '2027-03-01 12:00-06');
SELECT test.ok(length(test.tk('a')) = 43 AND test.tk('a') !~ '[+/=]', 'token 43 url-safe chars');
RESET ROLE;
SELECT test.ok((SELECT count(*) FROM public.bookings WHERE source = 'web' AND status = 'confirmed') = 1, 'booking stored');
SELECT test.ok((SELECT lower(during) = '2027-03-03 10:00-06' AND upper(during) = '2027-03-03 11:00-06' AND client_email = 'ann@test.invalid' AND buffer_after_minutes = 15 FROM public.bookings), 'during, email lowercased, buffer copied');
SELECT test.ok((SELECT manage_token_hash = sha256(convert_to(test.tk('a'), 'UTF8')) FROM public.bookings), 'sha256 of token stored, not token');

-- errors
SELECT test.as_service();
SELECT test.ok(test.raises_msg(test.book('2027-03-03 10:00-06', 'two@test.invalid'), 'slot_taken'), 'same slot: slot_taken');
SELECT test.ok(test.raises_msg(test.book('2027-03-03 10:30-06', 'two@test.invalid'), 'slot_taken'), 'overlapping slot: slot_taken');
SELECT test.ok(test.raises_msg(test.book('2027-03-03 03:00-06', 'two@test.invalid'), 'slot_unavailable'), 'outside hours: slot_unavailable');
SELECT test.ok(test.raises_msg(test.book('2027-03-03 10:07-06', 'two@test.invalid'), 'slot_unavailable'), 'off step: slot_unavailable');
SELECT test.ok(test.raises_msg(test.book('2027-03-02 10:00-06', 'two@test.invalid'), 'slot_unavailable'), 'inside min notice: slot_unavailable');
SELECT test.ok(test.raises_msg(test.book('2027-03-03 12:00-06', 'not-an-email'), 'invalid_input'), 'bad email: invalid_input');
SELECT test.ok(test.raises_msg($$SELECT * FROM public.book_slot(test.svc('whole-being-massage'), '2027-03-03 12:00-06', '', 'a@test.invalid', '', '', false, '2027-03-01 12:00-06')$$, 'invalid_input'), 'empty name: invalid_input');
SELECT test.ok(test.raises_msg($$SELECT * FROM public.book_slot(test.svc('whole-being-massage'), '2027-03-03 12:00-06', 'A', 'a@test.invalid', repeat('9', 41), '', false, '2027-03-01 12:00-06')$$, 'invalid_input'), 'long phone: invalid_input');
SELECT test.ok(test.raises_msg($$SELECT * FROM public.book_slot(NULL, '2027-03-03 12:00-06', 'A', 'a@test.invalid', '', '', false, '2027-03-01 12:00-06')$$, 'slot_unavailable'), 'null service: slot_unavailable');

-- rate limit: 5 per email per hour (successes)
INSERT INTO test.tok SELECT 'r' || i, manage_token FROM generate_series(1, 5) i, LATERAL public.book_slot(test.svc('whole-being-massage'), '2027-03-04 10:00-06'::timestamptz + (i - 1) * interval '90 minutes', 'Rae', 'rl@test.invalid', '', '', false, '2027-03-01 12:00-06');
SELECT test.ok(test.raises_msg(test.book('2027-03-05 10:00-06', 'rl@test.invalid'), 'rate_limited'), 'sixth booking/hour: rate_limited');

-- token reads
INSERT INTO test.tok SELECT 'b', manage_token FROM public.book_slot(test.svc('whole-being-massage'), '2027-03-05 10:00-06', 'Bob', 'bob@test.invalid', '', '', false, '2027-03-01 12:00-06');
SELECT test.as_anon();
SELECT test.ok((SELECT can_cancel AND status = 'confirmed' AND client_name = 'Ann' AND starts_at = '2027-03-03 10:00-06' AND ends_at = '2027-03-03 11:00-06' AND service_name ->> 'en' = 'Whole-Being Massage'
                 FROM public.get_booking_by_token(test.tk('a'), '2027-03-01 12:00-06')), 'get by token: details + can_cancel');
SELECT test.ok((SELECT service_id = test.svc('whole-being-massage') FROM public.get_booking_by_token(test.tk('a'), '2027-03-01 12:00-06')), 'get by token: service_id for reschedule');
SELECT test.ok(NOT (SELECT can_cancel FROM public.get_booking_by_token(test.tk('a'), '2027-03-02 12:00-06')), 'can_cancel false inside cutoff');
SELECT test.ok(test.raises_msg($$SELECT * FROM public.get_booking_by_token('nope')$$, 'not_found'), 'get wrong token: not_found');
SELECT test.ok(test.raises_msg($$SELECT * FROM public.get_booking_by_token('')$$, 'not_found'), 'get empty token: not_found');

-- reschedule
SELECT test.ok(test.raises_msg(format($$SELECT public.reschedule_by_token(%L, '2027-03-05 10:00-06', '2027-03-01 12:00-06')$$, test.tk('a')), 'slot_taken'), 'reschedule onto taken slot: slot_taken');
SELECT test.ok(test.raises_msg(format($$SELECT public.reschedule_by_token(%L, '2027-03-03 03:00-06', '2027-03-01 12:00-06')$$, test.tk('a')), 'slot_unavailable'), 'reschedule outside hours: slot_unavailable');
SELECT test.ok(test.raises_msg($$SELECT public.reschedule_by_token('nope', '2027-03-03 10:00-06', '2027-03-01 12:00-06')$$, 'not_found'), 'reschedule wrong token: not_found');
SELECT test.ok(test.raises_msg(format($$SELECT public.reschedule_by_token(%L, '2027-03-06 10:00-06', '2027-03-02 12:00-06')$$, test.tk('a')), 'too_late'), 'reschedule inside cutoff: too_late');
-- overlapping own old slot allowed (own booking ignored)
SELECT test.ok(test.allowed(format($$SELECT public.reschedule_by_token(%L, '2027-03-03 10:30-06', '2027-03-01 12:00-06')$$, test.tk('a'))), 'reschedule overlapping own slot ok');
RESET ROLE;
SELECT test.ok((SELECT lower(during) = '2027-03-03 10:30-06' AND upper(during) = '2027-03-03 11:30-06' FROM public.bookings WHERE client_name = 'Ann' AND client_email = 'ann@test.invalid'), 'reschedule moved during, same length');
SELECT test.as_anon();

-- cancel
SELECT test.ok(test.raises_msg($$SELECT public.cancel_by_token('nope', '2027-03-01 12:00-06')$$, 'not_found'), 'cancel wrong token: not_found');
SELECT test.ok(test.raises_msg(format($$SELECT public.cancel_by_token(%L, '2027-03-04 12:00-06')$$, test.tk('b')), 'too_late'), 'cancel inside cutoff: too_late');
SELECT test.ok(test.allowed(format($$SELECT public.cancel_by_token(%L, '2027-03-01 12:00-06')$$, test.tk('b'))), 'cancel happy path');
SELECT test.ok(test.raises_msg(format($$SELECT public.cancel_by_token(%L, '2027-03-01 12:00-06')$$, test.tk('b')), 'not_cancellable'), 'cancel twice: not_cancellable');
SELECT test.ok(test.raises_msg(format($$SELECT public.reschedule_by_token(%L, '2027-03-05 11:00-06', '2027-03-01 12:00-06')$$, test.tk('b')), 'not_cancellable'), 'reschedule cancelled: not_cancellable');
SELECT test.ok((SELECT status = 'cancelled' AND NOT can_cancel FROM public.get_booking_by_token(test.tk('b'), '2027-03-01 12:00-06')), 'status cancelled via token');
RESET ROLE;
SELECT test.ok((SELECT cancelled_at = '2027-03-01 12:00-06' FROM public.bookings WHERE client_name = 'Bob'), 'cancelled_at set from p_now');
SELECT test.as_service();
SELECT test.ok(test.allowed(test.book('2027-03-05 10:00-06', 'bob2@test.invalid')), 'cancelled slot rebookable');

-- admin RPCs
SELECT test.as_anon();
SELECT test.ok(test.denied($$SELECT public.admin_set_booking_status(gen_random_uuid(), 'completed')$$), 'anon cannot call admin rpc');
SELECT test.as_user('00000000-0000-0000-0000-00000000b001');
SELECT test.ok(test.raises_msg($$SELECT * FROM public.admin_create_booking(test.svc('whole-being-massage'), '2027-03-07 10:00-06', 'X', '', '', '')$$, 'forbidden'), 'non-admin create: forbidden');
SELECT test.ok(test.raises_msg($$SELECT public.admin_move_booking(gen_random_uuid(), '2027-03-07 10:00-06')$$, 'forbidden'), 'non-admin move: forbidden');
SELECT test.ok(test.raises_msg($$SELECT public.admin_set_booking_status(gen_random_uuid(), 'completed')$$, 'forbidden'), 'non-admin status: forbidden');

SELECT test.as_user('00000000-0000-0000-0000-00000000a001');
-- Sunday, closed, in the past of notice window: admin may
SELECT test.ok(test.allowed($$SELECT * FROM public.admin_create_booking(test.svc('whole-being-massage'), '2027-03-07 10:00-06', 'Walkin', '', '', 'cash')$$), 'admin create outside hours');
SELECT test.ok((SELECT source = 'admin' FROM public.bookings WHERE client_name = 'Walkin'), 'admin booking source=admin');
SELECT test.ok(test.raises_msg($$SELECT * FROM public.admin_create_booking(test.svc('whole-being-massage'), '2027-03-07 10:30-06', 'Dup', '', '', '')$$, 'slot_taken'), 'admin create overlap: slot_taken');
SELECT test.ok(test.raises_msg($$SELECT * FROM public.admin_create_booking(test.svc('whole-being-massage'), '2027-03-07 14:00-06', 'Bad', 'nope', '', '')$$, 'invalid_input'), 'admin create bad email: invalid_input');
SELECT test.ok(test.raises_msg($$SELECT * FROM public.admin_create_booking(test.svc('reiki'), '2027-03-07 14:00-06', 'NoDur', '', '', '')$$, 'invalid_input'), 'admin create no duration: invalid_input');
SELECT test.ok(test.allowed($$SELECT * FROM public.admin_create_booking(test.svc('whole-being-massage'), '2027-03-07 14:00-06', 'Other', '', '', '')$$), 'admin create second');
SELECT test.ok(test.raises_msg($$SELECT public.admin_move_booking((SELECT id FROM public.bookings WHERE client_name = 'Other'), '2027-03-07 10:30-06')$$, 'slot_taken'), 'admin move onto taken: slot_taken');
SELECT test.ok(test.allowed($$SELECT public.admin_move_booking((SELECT id FROM public.bookings WHERE client_name = 'Other'), '2027-03-07 16:00-06')$$), 'admin move ok');
SELECT test.ok((SELECT lower(during) = '2027-03-07 16:00-06' AND upper(during) = '2027-03-07 17:00-06' FROM public.bookings WHERE client_name = 'Other'), 'admin move keeps length');
SELECT test.ok(test.raises_msg($$SELECT public.admin_move_booking(gen_random_uuid(), '2027-03-07 16:00-06')$$, 'not_found'), 'admin move missing: not_found');
SELECT test.ok(test.allowed($$SELECT public.admin_set_booking_status((SELECT id FROM public.bookings WHERE client_name = 'Other'), 'cancelled')$$), 'admin cancel');
SELECT test.ok((SELECT status = 'cancelled' AND cancelled_at IS NOT NULL FROM public.bookings WHERE client_name = 'Other'), 'cancelled_at stamped');
SELECT test.ok(test.raises_msg($$SELECT public.admin_set_booking_status((SELECT id FROM public.bookings WHERE client_name = 'Other'), 'bogus')$$, 'invalid_input'), 'bad status: invalid_input');
SELECT test.ok(test.allowed($$SELECT public.admin_set_booking_status((SELECT id FROM public.bookings WHERE client_name = 'Walkin'), 'no_show')$$), 'admin no_show');
