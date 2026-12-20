-- Content RLS: anon reads published content only; only admins write.

INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.invalid'),
  ('00000000-0000-0000-0000-00000000b001', 'user@test.invalid');
INSERT INTO public.profiles (id, role) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'admin'),
  ('00000000-0000-0000-0000-00000000b001', 'member');

INSERT INTO public.testimonials (sort, quote, author) VALUES (99, '{"en":"t"}', 'X');
INSERT INTO public.posts (slug, title, body, published_at) VALUES
  ('live', '{"en":"Live"}', '{"en":"b"}', now()),
  ('draft', '{"en":"Draft"}', '{"en":"b"}', NULL);
INSERT INTO public.classes (sort, title, body, active) VALUES
  (98, '{"en":"On"}', '{"en":"b"}', true),
  (99, '{"en":"Off"}', '{"en":"b"}', false);

-- localized domain
SELECT test.ok(test.rejects($$INSERT INTO public.faqs (question, answer) VALUES ('{"es":"x"}', '{"en":"a"}')$$), 'localized requires en');
SELECT test.ok(test.rejects($$INSERT INTO public.faqs (question, answer) VALUES ('"x"', '{"en":"a"}')$$), 'localized must be object');

-- anon
SELECT test.as_anon();
SELECT test.ok(test.visible('SELECT 1 FROM public.testimonials WHERE sort = 99') = 1, 'anon reads testimonials');
SELECT test.ok(test.visible('SELECT 1 FROM public.site_settings') = 1, 'anon reads site_settings');
SELECT test.ok(test.visible($$SELECT 1 FROM public.posts WHERE slug = 'draft'$$) = 0, 'anon cannot see draft posts');
SELECT test.ok(test.visible($$SELECT 1 FROM public.posts WHERE slug = 'live'$$) = 1, 'anon sees published posts');
SELECT test.ok(test.visible('SELECT 1 FROM public.classes WHERE sort = 99') = 0, 'anon cannot see inactive classes');
SELECT test.ok(test.visible('SELECT 1 FROM public.profiles') = 0, 'anon cannot see profiles');
SELECT test.ok(test.denied($$INSERT INTO public.testimonials (quote, author) VALUES ('{"en":"x"}', 'A')$$), 'anon cannot insert');
SELECT test.ok(test.affected($$UPDATE public.testimonials SET author = 'Y' WHERE sort = 99$$) = 0, 'anon update touches nothing');
SELECT test.ok(public.is_admin() = false, 'anon is not admin');

-- non-admin user
SELECT test.as_user('00000000-0000-0000-0000-00000000b001');
SELECT test.ok(public.is_admin() = false, 'member is not admin');
SELECT test.ok(test.denied($$INSERT INTO public.faqs (question, answer) VALUES ('{"en":"q"}', '{"en":"a"}')$$), 'member cannot insert');
SELECT test.ok(test.affected($$UPDATE public.profiles SET role = 'admin' WHERE id = auth.uid()$$) <= 0, 'member cannot self-promote');
SELECT test.ok(test.visible('SELECT 1 FROM public.profiles') = 1, 'member sees own profile only');

-- admin
SELECT test.as_user('00000000-0000-0000-0000-00000000a001');
SELECT test.ok(public.is_admin(), 'admin is admin');
SELECT test.ok(test.allowed($$INSERT INTO public.faqs (question, answer) VALUES ('{"en":"q"}', '{"en":"a"}')$$), 'admin inserts');
SELECT test.ok(test.visible($$SELECT 1 FROM public.posts WHERE slug = 'draft'$$) = 1, 'admin sees drafts');
SELECT test.ok(test.visible('SELECT 1 FROM public.classes WHERE sort = 99') = 1, 'admin sees inactive classes');
SELECT test.ok(test.affected($$UPDATE public.site_settings SET phone = '1'$$) = 1, 'admin updates settings');
SELECT test.ok(test.allowed('DELETE FROM public.testimonials WHERE sort = 99'), 'admin deletes');
SELECT test.ok(test.rejects('INSERT INTO public.site_settings (id) VALUES (2)'), 'site_settings is single row');

-- updated_at trigger
SELECT test.ok((SELECT updated_at > '2000-01-01' FROM public.site_settings), 'updated_at set');
