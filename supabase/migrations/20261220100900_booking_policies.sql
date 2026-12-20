-- Booking RLS. anon: only booking_settings (no secrets). Admin: manage. Writes by clients go through RPCs.

do $$
declare t text;
begin
  foreach t in array array['booking_settings', 'weekly_hours', 'date_overrides', 'time_off', 'bookings', 'external_busy', 'rate_limits'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy "booking_settings: public read" on public.booking_settings
  for select to anon, authenticated using (true);
create policy "booking_settings: admin update" on public.booking_settings
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

do $$
declare t text;
begin
  foreach t in array array['weekly_hours', 'date_overrides', 'time_off', 'bookings'] loop
    execute format(
      'create policy "%1$s: admin all" on public.%1$I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
end $$;

-- Sync worker (service role) owns writes.
create policy "external_busy: admin read" on public.external_busy
  for select to authenticated using ((select public.is_admin()));

-- rate_limits: no policy. Definer functions only.
