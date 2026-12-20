-- Public booking reads for the /book page: earliest open slot + public settings. No table access for anon.

-- Earliest slot inside the horizon. Walks _slots in 62-day windows (its max span). Null = none.
create function public.next_slot(p_service uuid, p_now timestamptz default now())
returns timestamptz
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_tz   text;
  v_h    int;
  v_day  date;
  v_end  date;
  v_slot timestamptz;
begin
  select timezone, horizon_days into v_tz, v_h from public.booking_settings where id = 1;
  if not found then return null; end if;
  v_day := (p_now at time zone v_tz)::date;
  v_end := ((p_now + make_interval(days => v_h)) at time zone v_tz)::date;
  while v_day <= v_end loop
    select min(q.slot_start) into v_slot from public._slots(p_service, v_day, v_day + 61, p_now, null, true) q;
    if v_slot is not null then return v_slot; end if;
    v_day := v_day + 62;
  end loop;
  return null;
end;
$$;

-- Settings the client shows (zone label, policy, cutoff). Nothing private here.
create function public.get_booking_info()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'timezone', s.timezone,
    'horizon_days', s.horizon_days,
    'min_notice_minutes', s.min_notice_minutes,
    'cancel_cutoff_minutes', s.cancel_cutoff_minutes,
    'policy', s.policy,
    'booking_enabled', s.booking_enabled)
  from public.booking_settings s where s.id = 1
$$;

revoke all on function public.next_slot(uuid, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.get_booking_info() from public, anon, authenticated, service_role;
grant execute on function public.next_slot(uuid, timestamptz) to anon, authenticated, service_role;
grant execute on function public.get_booking_info() to anon, authenticated, service_role;
