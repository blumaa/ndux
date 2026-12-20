-- Faithful restore vs old Squarespace site (owner request 2026-12-20).
-- Map pin, About in-text links, all classes shown, workshop feedback back in coaching, meditation text once.

-- map pin: OSM geocode of 314 Clifton Ave, Minneapolis 55403. Admin-editable.
alter table public.site_settings
  add column map_lat double precision check (map_lat between -90 and 90),
  add column map_lng double precision check (map_lng between -180 and 180);
update public.site_settings set map_lat = 44.9664269, map_lng = -93.2840381 where id = 1;

-- credentials: optional link (old About page linked two of them)
alter table public.credentials add column url text not null default '';
update public.credentials set url = 'https://www.culturalwellnesscenter.org'
 where title->>'en' like '%Cultural Wellness Center%';
update public.credentials set url = 'https://www.asdicircle.org/'
 where title->>'en' like 'ASDIC%';

-- classes: old site listed all of them
update public.classes set active = true;

-- workshop feedback: lived inside coaching section on old site
update public.services set body = jsonb_build_object(
  'en', (body->>'en') || $t$<p><em>Feedback from half-day workshop with Veterinary Behavior Specialties of MN in Hopkins, MN:</em></p><blockquote><p>"Nicole did a Mind Body Workshop for our high stress business today - absolutely phenomenal. Highly recommend!"</p></blockquote>$t$,
  'es', (body->>'es') || $t$<p><em>Comentarios del taller de medio día con Veterinary Behavior Specialties of MN en Hopkins, MN:</em></p><blockquote><p>"Nicole dio hoy un taller de mente-cuerpo en nuestro negocio, que tiene mucho estrés: ¡absolutamente fenomenal! ¡Muy recomendable!"</p></blockquote>$t$)
 where slug = 'mind-body-coaching';
delete from public.page_sections where page_slug = 'services' and kind = 'quote';

-- meditation: summary duplicated body's first sentence
update public.services set summary = null where slug = 'meditation';
