-- Booking RPCs. All SECURITY DEFINER, search_path ''. Time = timestamptz; local rules via booking_settings.timezone.
--
-- ERROR CODE CONTRACT. Stable text in the exception message (SQLSTATE P0001). Frontend maps message -> i18n key.
--   invalid_input    name/email/phone/notes/status bad, or service has no duration
--   rate_limited     >5 bookings per email per hour (book_slot)
--   slot_unavailable p_start is not an offered slot (hours, step, notice, horizon, disabled, service off)
--   slot_taken       p_start is offered by hours but overlaps a booking/time off/busy block (or lost a race, 23P01)
--   not_found        token/booking unknown
--   not_cancellable  booking status is not confirmed
--   too_late         inside cancel_cutoff_minutes of start
--   forbidden        caller not admin
--
-- SLOT RULES. Window = override for local date if any, else weekly_hours for extract(dow). Local date+time ->
-- timestamptz via AT TIME ZONE (DST safe, never +24h). Service time must lie inside the window. Buffers
-- may extend past opening hours but must not overlap other confirmed bookings, time_off, external_busy.

-- ===== internal: slot generator =====
create function public._slots(
  p_service uuid, p_from date, p_to date, p_now timestamptz, p_ignore uuid, p_conflicts boolean
) returns table(slot_start timestamptz, slot_end timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
declare
  s   public.booking_settings;
  v_dur int; v_bb int; v_ba int;
  v_from date; v_to date;
begin
  select * into s from public.booking_settings where id = 1;
  if not found or not s.booking_enabled then return; end if;

  select sv.duration_minutes, sv.buffer_before_minutes, sv.buffer_after_minutes
    into v_dur, v_bb, v_ba
    from public.services sv
    where sv.id = p_service and sv.active and sv.bookable and sv.duration_minutes is not null;
  if not found then return; end if;

  -- Never before today (local). Max span 62 days.
  v_from := greatest(p_from, (p_now at time zone s.timezone)::date);
  v_to := least(p_to, v_from + 61);
  if v_to < v_from then return; end if;

  return query
  with days as (
    select g::date as day from generate_series(v_from::timestamp, v_to::timestamp, interval '1 day') g
  ),
  windows as (
    select d.day, o.start_time as st, o.end_time as et
      from days d join public.date_overrides o on o.day = d.day
      where not o.closed
    union all
    select d.day, w.start_time, w.end_time
      from days d join public.weekly_hours w on w.weekday = extract(dow from d.day)::int
      where not exists (select 1 from public.date_overrides o where o.day = d.day)
  ),
  win as (
    select (w.day + w.st) at time zone s.timezone as ws, (w.day + w.et) at time zone s.timezone as we
      from windows w
  ),
  cand as (
    select g as c_start, g + make_interval(mins => v_dur) as c_end
      from win, generate_series(win.ws, win.we - make_interval(mins => v_dur), make_interval(mins => s.slot_step_minutes)) g
  )
  select c.c_start, c.c_end
    from cand c
    where c.c_start >= p_now + make_interval(mins => s.min_notice_minutes)
      and c.c_start < p_now + make_interval(mins => s.horizon_days * 1440)
      and (
        not p_conflicts
        or not (
          exists (select 1 from public.bookings b
                   where b.status = 'confirmed' and b.id is distinct from p_ignore
                     and b.blocked && public.booking_blocked(tstzrange(c.c_start, c.c_end, '[)'), v_bb, v_ba))
          or exists (select 1 from public.time_off t
                      where t.during && public.booking_blocked(tstzrange(c.c_start, c.c_end, '[)'), v_bb, v_ba))
          or exists (select 1 from public.external_busy x
                      where x.during && public.booking_blocked(tstzrange(c.c_start, c.c_end, '[)'), v_bb, v_ba))
        )
      )
    order by c.c_start;
end;
$$;

-- ===== internal: assert p_start is an offered slot; return its end =====
create function public._check_slot(p_service uuid, p_start timestamptz, p_now timestamptz, p_ignore uuid)
returns timestamptz
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_tz  text;
  v_day date;
  v_end timestamptz;
begin
  select timezone into v_tz from public.booking_settings where id = 1;
  v_day := (p_start at time zone v_tz)::date;

  select q.slot_end into v_end from public._slots(p_service, v_day, v_day, p_now, p_ignore, true) q
    where q.slot_start = p_start;
  if found then return v_end; end if;

  perform 1 from public._slots(p_service, v_day, v_day, p_now, p_ignore, false) q where q.slot_start = p_start;
  if found then raise exception 'slot_taken'; end if;
  raise exception 'slot_unavailable';
end;
$$;

-- ===== public: list slots =====
create function public.get_slots(p_service uuid, p_from date, p_to date, p_now timestamptz default now())
returns table(slot_start timestamptz, slot_end timestamptz)
language sql stable security definer set search_path = ''
as $$
  select q.slot_start, q.slot_end from public._slots(p_service, p_from, p_to, p_now, null, true) q
$$;

-- ===== internal: input validation (client_*). Raises invalid_input =====
create function public._validate_client(p_name text, p_email text, p_phone text, p_notes text, p_email_required boolean)
returns void
language plpgsql immutable set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if length(trim(coalesce(p_name, ''))) not between 1 and 120 then raise exception 'invalid_input'; end if;
  if v_email = '' and not p_email_required then
    null;
  elsif length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_input';
  end if;
  if length(coalesce(p_phone, '')) > 40 then raise exception 'invalid_input'; end if;
  if length(coalesce(p_notes, '')) > 2000 then raise exception 'invalid_input'; end if;
end;
$$;

-- ===== book_slot (service_role: Edge Function after Turnstile) =====
create function public.book_slot(
  p_service uuid, p_start timestamptz, p_name text, p_email text, p_phone text, p_notes text,
  p_first_visit boolean, p_now timestamptz default now()
) returns table(booking_id uuid, manage_token text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_n     int;
  v_end   timestamptz;
  v_bb    int;
  v_ba    int;
  v_id    uuid;
  v_token text;
begin
  perform public._validate_client(p_name, p_email, p_phone, p_notes, true);

  -- Per-email throttle. A raise rolls the increment back: counts successes only. IP limit lives in the Edge Function.
  insert into public.rate_limits as r (bucket, key_hash, window_start, count)
  values ('book', encode(sha256(convert_to(v_email, 'UTF8')), 'hex'), date_trunc('hour', p_now), 1)
  on conflict (bucket, key_hash, window_start) do update set count = r.count + 1
  returning r.count into v_n;
  if v_n > 5 then raise exception 'rate_limited'; end if;

  v_end := public._check_slot(p_service, p_start, p_now, null);
  select sv.buffer_before_minutes, sv.buffer_after_minutes into v_bb, v_ba from public.services sv where sv.id = p_service;

  v_token := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=', '-_');

  begin
    insert into public.bookings (
      service_id, during, buffer_before_minutes, buffer_after_minutes, source,
      client_name, client_email, client_phone, notes, first_visit, manage_token_hash
    ) values (
      p_service, tstzrange(p_start, v_end, '[)'), v_bb, v_ba, 'web',
      trim(p_name), v_email, trim(coalesce(p_phone, '')), trim(coalesce(p_notes, '')),
      coalesce(p_first_visit, false), sha256(convert_to(v_token, 'UTF8'))
    ) returning id into v_id;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;

  return query select v_id, v_token;
end;
$$;

-- ===== token RPCs (anon; token = 256-bit secret) =====
create function public.get_booking_by_token(p_token text, p_now timestamptz default now())
returns table(service_id uuid, service_name jsonb, starts_at timestamptz, ends_at timestamptz, status text, client_name text, can_cancel boolean)
language plpgsql stable security definer set search_path = ''
as $$
declare
  b public.bookings;
  v_cutoff int;
begin
  select * into b from public.bookings x where x.manage_token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8'));
  if not found then raise exception 'not_found'; end if;
  select cancel_cutoff_minutes into v_cutoff from public.booking_settings where id = 1;

  return query
  select sv.id, sv.name::jsonb, lower(b.during), upper(b.during), b.status, b.client_name,
         (b.status = 'confirmed' and p_now < lower(b.during) - make_interval(mins => v_cutoff))
    from public.services sv where sv.id = b.service_id;
end;
$$;

create function public.cancel_by_token(p_token text, p_now timestamptz default now())
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  b public.bookings;
  v_cutoff int;
begin
  select * into b from public.bookings x
    where x.manage_token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8')) for update;
  if not found then raise exception 'not_found'; end if;
  if b.status <> 'confirmed' then raise exception 'not_cancellable'; end if;
  select cancel_cutoff_minutes into v_cutoff from public.booking_settings where id = 1;
  if p_now >= lower(b.during) - make_interval(mins => v_cutoff) then raise exception 'too_late'; end if;

  update public.bookings set status = 'cancelled', cancelled_at = p_now where id = b.id;
end;
$$;

create function public.reschedule_by_token(p_token text, p_start timestamptz, p_now timestamptz default now())
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  b public.bookings;
  v_cutoff int;
  v_end timestamptz;
begin
  select * into b from public.bookings x
    where x.manage_token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8')) for update;
  if not found then raise exception 'not_found'; end if;
  if b.status <> 'confirmed' then raise exception 'not_cancellable'; end if;
  select cancel_cutoff_minutes into v_cutoff from public.booking_settings where id = 1;
  if p_now >= lower(b.during) - make_interval(mins => v_cutoff) then raise exception 'too_late'; end if;

  v_end := public._check_slot(b.service_id, p_start, p_now, b.id);
  begin
    update public.bookings set during = tstzrange(p_start, v_end, '[)') where id = b.id;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;
end;
$$;

-- ===== admin RPCs (authenticated + is_admin) =====
create function public.admin_create_booking(
  p_service uuid, p_start timestamptz, p_name text, p_email text, p_phone text, p_notes text
) returns table(booking_id uuid)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_dur int; v_bb int; v_ba int;
  v_id uuid;
begin
  if not (select public.is_admin()) then raise exception 'forbidden'; end if;
  perform public._validate_client(p_name, p_email, p_phone, p_notes, false);

  select sv.duration_minutes, sv.buffer_before_minutes, sv.buffer_after_minutes into v_dur, v_bb, v_ba
    from public.services sv where sv.id = p_service;
  if v_dur is null then raise exception 'invalid_input'; end if;

  -- No hours, notice or horizon check: admin may book anytime. Overlap still enforced.
  begin
    insert into public.bookings (
      service_id, during, buffer_before_minutes, buffer_after_minutes, source,
      client_name, client_email, client_phone, notes
    ) values (
      p_service, tstzrange(p_start, p_start + make_interval(mins => v_dur), '[)'), v_bb, v_ba, 'admin',
      trim(p_name), lower(trim(coalesce(p_email, ''))), trim(coalesce(p_phone, '')), trim(coalesce(p_notes, ''))
    ) returning id into v_id;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;

  return query select v_id;
end;
$$;

create function public.admin_move_booking(p_id uuid, p_start timestamptz)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  b public.bookings;
begin
  if not (select public.is_admin()) then raise exception 'forbidden'; end if;
  select * into b from public.bookings x where x.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  begin
    update public.bookings
      set during = tstzrange(p_start, p_start + (upper(b.during) - lower(b.during)), '[)')
      where id = p_id;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;
end;
$$;

create function public.admin_set_booking_status(p_id uuid, p_status text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not (select public.is_admin()) then raise exception 'forbidden'; end if;
  if p_status is null or p_status not in ('confirmed', 'cancelled', 'completed', 'no_show') then
    raise exception 'invalid_input';
  end if;
  begin
    update public.bookings
      set status = p_status,
          cancelled_at = case when p_status = 'cancelled' then coalesce(cancelled_at, now()) else null end
      where id = p_id;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;
  if not found then raise exception 'not_found'; end if;
end;
$$;

-- ===== grants: explicit. Platform default-privileges hand EXECUTE to API roles, so revoke them by name =====
revoke all on function public._slots(uuid, date, date, timestamptz, uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public._check_slot(uuid, timestamptz, timestamptz, uuid) from public, anon, authenticated, service_role;
revoke all on function public._validate_client(text, text, text, text, boolean) from public, anon, authenticated, service_role;
revoke all on function public.get_slots(uuid, date, date, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.book_slot(uuid, timestamptz, text, text, text, text, boolean, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.get_booking_by_token(text, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.cancel_by_token(text, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.reschedule_by_token(text, timestamptz, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.admin_create_booking(uuid, timestamptz, text, text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.admin_move_booking(uuid, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.admin_set_booking_status(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.booking_blocked(tstzrange, int, int) from public, anon, authenticated, service_role;

grant execute on function public.get_slots(uuid, date, date, timestamptz) to anon, authenticated, service_role;
grant execute on function public.book_slot(uuid, timestamptz, text, text, text, text, boolean, timestamptz) to service_role;
grant execute on function public.get_booking_by_token(text, timestamptz) to anon, authenticated, service_role;
grant execute on function public.cancel_by_token(text, timestamptz) to anon, authenticated, service_role;
grant execute on function public.reschedule_by_token(text, timestamptz, timestamptz) to anon, authenticated, service_role;
grant execute on function public.admin_create_booking(uuid, timestamptz, text, text, text, text) to authenticated;
grant execute on function public.admin_move_booking(uuid, timestamptz) to authenticated;
grant execute on function public.admin_set_booking_status(uuid, text) to authenticated;

-- Generated column runs as the inserting role: needs EXECUTE. Pure function, harmless.
grant execute on function public.booking_blocked(tstzrange, int, int) to authenticated, service_role;
