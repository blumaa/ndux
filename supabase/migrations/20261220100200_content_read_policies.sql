-- Anyone reads public content. Drafts/inactive rows hidden (admins see them via write policy).

do $$
declare t text;
begin
  foreach t in array array[
    'site_settings', 'site_copy', 'pages', 'page_sections', 'price_groups',
    'price_items', 'benefit_groups', 'testimonials', 'faqs', 'credentials'
  ] loop
    execute format(
      'create policy "%1$s: public read" on public.%1$I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

create policy "services: public read active" on public.services
  for select to anon, authenticated using (active);

create policy "classes: public read active" on public.classes
  for select to anon, authenticated using (active);

create policy "posts: public read published" on public.posts
  for select to anon, authenticated using (published_at is not null and published_at <= now());
