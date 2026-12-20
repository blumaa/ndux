-- Faithful restore: content the rebuild dropped or rearranged vs the old site.

-- classes: all three shown again (old site listed every course)
SELECT test.ok((SELECT count(*) FROM public.classes WHERE active) = 3, 'all classes active');

-- credentials: in-text links from old About page
SELECT test.ok((SELECT url FROM public.credentials WHERE title->>'en' LIKE '%Cultural Wellness Center%') = 'https://www.culturalwellnesscenter.org', 'cultural wellness link');
SELECT test.ok((SELECT url FROM public.credentials WHERE title->>'en' LIKE 'ASDIC%') = 'https://www.asdicircle.org/', 'asdic link');
SELECT test.ok((SELECT count(*) FROM public.credentials WHERE url <> '') = 2, 'only two credential links');

-- map pin at studio (314 Clifton Ave, OSM geocode)
SELECT test.ok((SELECT map_lat BETWEEN 44.96 AND 44.97 AND map_lng BETWEEN -93.29 AND -93.28 FROM public.site_settings), 'map pin at studio');

-- workshop feedback back inside coaching service, not a page-top quote
SELECT test.ok(NOT EXISTS (SELECT 1 FROM public.page_sections WHERE page_slug = 'services' AND kind = 'quote'), 'no services quote section');
SELECT test.ok((SELECT body->>'en' LIKE '%Veterinary Behavior Specialties%' AND body->>'es' LIKE '%Veterinary Behavior Specialties%' FROM public.services WHERE slug = 'mind-body-coaching'), 'coaching body has workshop feedback');

-- meditation: text once (body only)
SELECT test.ok((SELECT summary IS NULL FROM public.services WHERE slug = 'meditation'), 'meditation summary dropped');
