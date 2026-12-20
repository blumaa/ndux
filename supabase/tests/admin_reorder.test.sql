-- admin_reorder: admin sets sort = position in given key list. Whitelisted tables only.

INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'admin@test.invalid'),
  ('00000000-0000-0000-0000-00000000b001', 'user@test.invalid');
INSERT INTO public.profiles (id, role) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'admin'),
  ('00000000-0000-0000-0000-00000000b001', 'member');

DELETE FROM public.faqs;
INSERT INTO public.faqs (id, sort, question, answer) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 0, '{"en":"one"}', '{"en":"a"}'),
  ('00000000-0000-0000-0000-0000000000f2', 1, '{"en":"two"}', '{"en":"a"}'),
  ('00000000-0000-0000-0000-0000000000f3', 2, '{"en":"three"}', '{"en":"a"}');

SELECT test.as_anon();
SELECT test.ok(test.rejects($$SELECT public.admin_reorder('faqs', array['00000000-0000-0000-0000-0000000000f3'])$$), 'anon refused');

SELECT test.as_user('00000000-0000-0000-0000-00000000b001');
SELECT test.ok(test.rejects($$SELECT public.admin_reorder('faqs', array['00000000-0000-0000-0000-0000000000f3'])$$), 'member refused');

SELECT test.as_user('00000000-0000-0000-0000-00000000a001');
SELECT public.admin_reorder('faqs', array[
  '00000000-0000-0000-0000-0000000000f3',
  '00000000-0000-0000-0000-0000000000f1',
  '00000000-0000-0000-0000-0000000000f2']);
SELECT test.ok(
  (SELECT array_agg(question->>'en' ORDER BY sort) FROM public.faqs) = array['three', 'one', 'two'],
  'admin reorders by key list');

SELECT public.admin_reorder('pages', array['contact', 'home']);
SELECT test.ok((SELECT sort FROM public.pages WHERE slug = 'contact') = 0, 'pages keyed by slug');

SELECT test.ok(test.rejects($$SELECT public.admin_reorder('profiles', array['x'])$$), 'non-whitelisted table refused');
SELECT test.ok(test.rejects($$SELECT public.admin_reorder('faqs', array['00000000-0000-0000-0000-0000000000ff'])$$), 'unknown key refused');
