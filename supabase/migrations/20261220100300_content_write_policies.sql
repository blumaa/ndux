-- Admins do everything (incl. reading drafts). Client writes use .select().single() so a refusal errors, never a silent 0-row 204.

do $$
declare t text;
begin
  foreach t in array array[
    'site_settings', 'site_copy', 'pages', 'page_sections', 'services', 'price_groups',
    'price_items', 'benefit_groups', 'testimonials', 'faqs', 'credentials', 'classes', 'posts'
  ] loop
    execute format(
      'create policy "%1$s: admin all" on public.%1$I for all to authenticated '
      'using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
end $$;
