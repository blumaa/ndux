-- site_content(): one public read of everything the site renders. Drafts + inactive rows never leak, even to admins.

INSERT INTO public.posts (slug, title, excerpt, body, published_at) VALUES
  ('sc-draft', '{"en":"Draft"}', '{"en":"x"}', '{"en":"x"}', NULL),
  ('sc-live',  '{"en":"Live"}',  '{"en":"x"}', '{"en":"x"}', now() - interval '1 day'),
  ('sc-later', '{"en":"Later"}', '{"en":"x"}', '{"en":"x"}', now() + interval '1 day');
INSERT INTO public.classes (sort, title, body, active) VALUES (99, '{"en":"sc-hidden"}', '{"en":"x"}', false);
INSERT INTO auth.users (id) VALUES ('00000000-0000-0000-0000-0000000005c1');
INSERT INTO public.profiles (id, role) VALUES ('00000000-0000-0000-0000-0000000005c1', 'admin')
  ON CONFLICT (id) DO UPDATE SET role = 'admin';

SELECT test.as_anon();
SELECT test.ok(test.allowed('SELECT public.site_content()'), 'anon executes site_content');
SELECT test.ok((SELECT public.site_content() ?& array['settings','copy','pages','sections','services','priceGroups','priceItems','benefitGroups','testimonials','faqs','credentials','classes','posts']), 'all keys present');
SELECT test.ok((SELECT public.site_content() -> 'settings' ->> 'phone') = '612-710-8248', 'settings object');
SELECT test.ok((SELECT jsonb_array_length(public.site_content() -> 'pages')) = 8, '8 pages');
SELECT test.ok((SELECT public.site_content() -> 'pages' -> 0 ->> 'slug') = 'home', 'pages sorted');
SELECT test.ok((SELECT count(*) FROM jsonb_array_elements(public.site_content() -> 'classes') k WHERE k -> 'title' ->> 'en' = 'sc-hidden') = 0, 'only active classes');
SELECT test.ok((SELECT jsonb_array_length(public.site_content() -> 'services')) = 8, 'active services');
SELECT test.ok((SELECT count(*) FROM jsonb_array_elements(public.site_content() -> 'posts') p WHERE p ->> 'slug' LIKE 'sc-%') = 1, 'only published posts');
SELECT test.ok((SELECT jsonb_typeof(public.site_content() -> 'copy')) = 'array', 'copy is array even if empty');

SELECT test.as_user('00000000-0000-0000-0000-0000000005c1');
SELECT test.ok((SELECT count(*) FROM jsonb_array_elements(public.site_content() -> 'posts') p WHERE p ->> 'slug' LIKE 'sc-%') = 1, 'admin: public view hides drafts');
SELECT test.ok((SELECT count(*) FROM jsonb_array_elements(public.site_content() -> 'classes') k WHERE k -> 'title' ->> 'en' = 'sc-hidden') = 0, 'admin: public view hides inactive');
