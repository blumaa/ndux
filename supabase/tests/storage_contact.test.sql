-- media bucket + contact inbox.

INSERT INTO auth.users (id) VALUES ('00000000-0000-0000-0000-00000000a001');
INSERT INTO public.profiles (id, role) VALUES ('00000000-0000-0000-0000-00000000a001', 'admin');

SELECT test.ok((SELECT public FROM storage.buckets WHERE id = 'media'), 'media bucket public');

SELECT test.as_anon();
SELECT test.ok(test.denied($$INSERT INTO storage.objects (bucket_id, name) VALUES ('media', 'x.jpg')$$), 'anon cannot upload');
SELECT test.ok(test.allowed($$SELECT public.submit_contact('Ann', 'ann@test.invalid', '', 'Hello there', '')$$), 'anon submits contact');
SELECT test.ok(test.raises_msg($$SELECT public.submit_contact('Ann', 'not-an-email', '', 'Hello', '')$$, 'invalid_email'), 'contact validates email');
SELECT test.ok(test.raises_msg($$SELECT public.submit_contact('', 'a@test.invalid', '', 'Hello', '')$$, 'invalid_name'), 'contact requires name');
SELECT test.ok(test.raises_msg($$SELECT public.submit_contact('A', 'a@test.invalid', '', '', '')$$, 'invalid_message'), 'contact requires message');
SELECT test.ok(test.visible('SELECT 1 FROM public.contact_messages') = 0, 'anon cannot read inbox');
SELECT test.ok(test.denied($$INSERT INTO public.contact_messages (name, email, message) VALUES ('a', 'a@b.co', 'm')$$), 'anon cannot insert inbox directly');

-- honeypot filled: silent success, nothing stored
SELECT public.submit_contact('Bot', 'bot@test.invalid', '', 'spam', 'http://spam');

-- throttle: 5 per email per hour
SELECT public.submit_contact('Ann', 'ann@test.invalid', '', 'm', '') FROM generate_series(1, 4);
SELECT test.ok(test.raises_msg($$SELECT public.submit_contact('Ann', 'ann@test.invalid', '', 'm', '')$$, 'rate_limited'), 'contact throttled');

SELECT test.as_user('00000000-0000-0000-0000-00000000a001');
SELECT test.ok(test.allowed($$INSERT INTO storage.objects (bucket_id, name) VALUES ('media', 'x.jpg')$$), 'admin uploads');
SELECT test.ok(test.visible('SELECT 1 FROM public.contact_messages') = 5, 'admin reads inbox, honeypot dropped');
SELECT test.ok(test.affected('UPDATE public.contact_messages SET read = true') = 5, 'admin marks read');
