-- Content seed: row counts, Spanish coverage, key facts, anon readability.

-- counts
SELECT test.ok((SELECT count(*) FROM public.pages) = 8, '8 pages');
SELECT test.ok((SELECT count(*) FROM public.pages WHERE slug = 'espanol') = 0, 'no espanol page');
SELECT test.ok((SELECT count(*) FROM public.services) = 8, '8 services');
SELECT test.ok((SELECT count(*) FROM public.services WHERE featured) = 5, '5 featured services');
SELECT test.ok((SELECT count(*) FROM public.price_groups) = 2, '2 price groups');
SELECT test.ok((SELECT count(*) FROM public.price_items i JOIN public.price_groups g ON g.id = i.group_id WHERE g.name->>'en' = 'Bodywork sessions') = 4, '4 bodywork price items');
SELECT test.ok((SELECT count(*) FROM public.price_items i JOIN public.price_groups g ON g.id = i.group_id WHERE g.name->>'en' = 'Mind-Body Coaching sessions') = 3, '3 coaching price items');
SELECT test.ok((SELECT price_cents FROM public.price_items WHERE label->>'en' = '60 minutes') = 10000, '60 min = $100');
SELECT test.ok((SELECT count(*) FROM public.benefit_groups) = 3, '3 benefit groups');
SELECT test.ok((SELECT count(*) FROM public.testimonials) = 6, '6 testimonials');
SELECT test.ok((SELECT count(*) FROM public.faqs) = 6, '6 faqs');
SELECT test.ok((SELECT count(*) FROM public.credentials) = 17, '17 credentials');
SELECT test.ok((SELECT count(*) FROM public.classes) = 3, '3 classes');
SELECT test.ok((SELECT count(*) FROM public.classes WHERE active) = 1, '1 active class');
SELECT test.ok((SELECT count(*) FROM public.posts) = 0, 'no posts');

-- site_settings facts
SELECT test.ok((SELECT phone FROM public.site_settings) = '612-710-8248', 'phone set');
SELECT test.ok((SELECT email FROM public.site_settings) = 'nmduxbury@gmail.com', 'email set');
SELECT test.ok((SELECT address_street || address_suite || address_city || address_region || address_postal FROM public.site_settings) = '314 Clifton AvenueSuite 303MinneapolisMN55403', 'address set');
SELECT test.ok((SELECT business_name <> '' AND logo_path <> '' AND facebook_url <> '' AND reviews_url <> '' FROM public.site_settings), 'settings strings set');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.site_settings WHERE coalesce(tagline->>'es','') = '' OR coalesce(parking_note->>'es','') = '' OR coalesce(accessibility_note->>'es','') = '' OR coalesce(language_note->>'es','') = '' OR coalesce(credits->>'es','') = '' OR coalesce(footer_tagline->>'es','') = ''), 'site_settings es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.site_settings WHERE tagline IS NULL OR parking_note IS NULL OR accessibility_note IS NULL OR language_note IS NULL OR credits IS NULL OR footer_tagline IS NULL), 'site_settings localized set');

-- es coverage (non-null localized values must have es)
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.pages WHERE coalesce(nav_label->>'es','') = '' OR coalesce(title->>'es','') = '' OR coalesce(description->>'es','') = '' OR (hero_caption IS NOT NULL AND coalesce(hero_caption->>'es','') = '')), 'pages es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.pages WHERE length(description->>'en') > 160 OR length(description->>'es') > 160), 'page descriptions <= 160');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.page_sections WHERE coalesce(body->>'es','') = '' OR (heading IS NOT NULL AND coalesce(heading->>'es','') = '') OR (caption IS NOT NULL AND coalesce(caption->>'es','') = '')), 'page_sections es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.services WHERE coalesce(name->>'es','') = '' OR (summary IS NOT NULL AND coalesce(summary->>'es','') = '') OR (body IS NOT NULL AND coalesce(body->>'es','') = '')), 'services es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.price_groups WHERE coalesce(name->>'es','') = '' OR (note IS NOT NULL AND coalesce(note->>'es','') = '')), 'price_groups es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.price_items WHERE coalesce(label->>'es','') = '' OR (note IS NOT NULL AND coalesce(note->>'es','') = '')), 'price_items es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.benefit_groups WHERE coalesce(name->>'es','') = '' OR jsonb_array_length(items) = 0 OR EXISTS (SELECT 1 FROM jsonb_array_elements(items) e WHERE coalesce(e->>'en','') = '' OR coalesce(e->>'es','') = '')), 'benefit_groups es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.testimonials WHERE coalesce(quote->>'es','') = '' OR author = ''), 'testimonials es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.faqs WHERE coalesce(question->>'es','') = '' OR coalesce(answer->>'es','') = ''), 'faqs es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.credentials WHERE coalesce(title->>'es','') = ''), 'credentials es complete');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.classes WHERE coalesce(title->>'es','') = '' OR coalesce(body->>'es','') = '' OR (summary IS NOT NULL AND coalesce(summary->>'es','') = '')), 'classes es complete');

-- structure
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.pages p WHERE p.slug NOT IN ('writings', 'faqs') AND NOT EXISTS (SELECT 1 FROM public.page_sections s WHERE s.page_slug = p.slug)), 'pages (except writings, faqs) have sections');
SELECT test.ok((SELECT count(*) FROM public.pages WHERE show_in_nav) = 8, 'all pages in nav');
SELECT test.ok(EXISTS (SELECT 1 FROM public.page_sections WHERE page_slug = 'services' AND kind = 'quote'), 'services quote section');
SELECT test.ok(NOT EXISTS (
  SELECT 1 FROM (
    SELECT body::text AS t FROM public.page_sections UNION ALL SELECT body::text FROM public.services
    UNION ALL SELECT body::text FROM public.classes UNION ALL SELECT answer::text FROM public.faqs
    UNION ALL SELECT credits::text FROM public.site_settings
  ) x WHERE t ~* '<(script|div|span|h[1-6]|img|br|table)'), 'rich text uses simple html only');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.pages WHERE title->>'en' ~ '<' OR nav_label->>'en' ~ '<' OR description->>'en' ~ '<'), 'page plain text fields have no html');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.page_sections WHERE body::text ~* 'triplehearthealing|shedul|fresha'), 'no stray email or booking links');
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.credentials c1 JOIN public.credentials c2 ON c1.sort = c2.sort AND c1.id < c2.id), 'credential sort unique');

-- anon
SELECT test.as_anon();
SELECT test.ok(test.visible($$SELECT 1 FROM public.page_sections WHERE page_slug = 'home'$$) >= 5, 'anon reads home sections');
SELECT test.ok(test.visible('SELECT 1 FROM public.pages') = 8, 'anon reads pages');
SELECT test.ok(test.visible('SELECT 1 FROM public.services') = 8, 'anon reads services');
SELECT test.ok(test.visible('SELECT 1 FROM public.classes') = 1, 'anon reads active classes only');
