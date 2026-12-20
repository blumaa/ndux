-- site_content(): all public content in one round trip. Site = small; one cached read beats 13 queries.
-- Explicit public filters (not RLS alone): an admin browsing the site sees what visitors see.
-- to_jsonb(row): new columns flow through without editing this function.

create or replace function public.site_content()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'settings',      (select to_jsonb(s) from public.site_settings s where s.id = 1),
    'copy',          coalesce((select jsonb_agg(to_jsonb(c) order by c.key, c.lang) from public.site_copy c), '[]'::jsonb),
    'pages',         coalesce((select jsonb_agg(to_jsonb(p) order by p.sort) from public.pages p), '[]'::jsonb),
    'sections',      coalesce((select jsonb_agg(to_jsonb(x) order by x.page_slug, x.sort) from public.page_sections x), '[]'::jsonb),
    'services',      coalesce((select jsonb_agg(to_jsonb(v) order by v.sort) from public.services v where v.active), '[]'::jsonb),
    'priceGroups',   coalesce((select jsonb_agg(to_jsonb(g) order by g.sort) from public.price_groups g), '[]'::jsonb),
    'priceItems',    coalesce((select jsonb_agg(to_jsonb(i) order by i.group_id, i.sort) from public.price_items i), '[]'::jsonb),
    'benefitGroups', coalesce((select jsonb_agg(to_jsonb(b) order by b.sort) from public.benefit_groups b), '[]'::jsonb),
    'testimonials',  coalesce((select jsonb_agg(to_jsonb(t) order by t.sort) from public.testimonials t), '[]'::jsonb),
    'faqs',          coalesce((select jsonb_agg(to_jsonb(f) order by f.sort) from public.faqs f), '[]'::jsonb),
    'credentials',   coalesce((select jsonb_agg(to_jsonb(r) order by r.sort) from public.credentials r), '[]'::jsonb),
    'classes',       coalesce((select jsonb_agg(to_jsonb(k) order by k.sort) from public.classes k where k.active), '[]'::jsonb),
    'posts',         coalesce((select jsonb_agg(to_jsonb(o) order by o.published_at desc)
                                 from public.posts o
                                where o.published_at is not null and o.published_at <= now()), '[]'::jsonb)
  )
$$;

revoke all on function public.site_content() from public;
grant execute on function public.site_content() to anon, authenticated, service_role;
