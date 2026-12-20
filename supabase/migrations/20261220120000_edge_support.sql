-- RPCs for Edge Functions (book, calendar sync). All: security definer, empty search_path, service_role only.
-- Refresh token lives in Supabase Vault (name google_refresh_token); vault.* referenced only inside plpgsql bodies.

-- ===== generic fixed-window rate limit =====
-- true = allowed. Counts every attempt (unlike book_slot's per-email success count).
create function public.rate_limit_allow(
  p_bucket text, p_key_hash text, p_window_seconds int, p_max int, p_now timestamptz default now()
) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_window timestamptz;
  v_n      int;
begin
  if p_window_seconds is null or p_window_seconds <= 0 or coalesce(p_bucket, '') = '' or coalesce(p_key_hash, '') = '' then
    raise exception 'invalid_input';
  end if;
  v_window := to_timestamp(floor(extract(epoch from p_now) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limits as r (bucket, key_hash, window_start, count)
  values (p_bucket, p_key_hash, v_window, 1)
  on conflict (bucket, key_hash, window_start) do update set count = r.count + 1
  returning r.count into v_n;
  return v_n <= p_max;
end;
$$;

-- ===== Google refresh token (Vault) =====
create function public.calendar_store_refresh_token(p_token text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if coalesce(p_token, '') = '' then raise exception 'invalid_input'; end if;
  select id into v_id from vault.decrypted_secrets where name = 'google_refresh_token';
  if v_id is null then
    perform vault.create_secret(p_token, 'google_refresh_token', 'Google Calendar OAuth refresh token');
  else
    perform vault.update_secret(v_id, p_token);
  end if;
end;
$$;

create function public.calendar_refresh_token() returns text
language plpgsql stable security definer set search_path = ''
as $$
begin
  return (select decrypted_secret from vault.decrypted_secrets where name = 'google_refresh_token');
end;
$$;

-- ===== connection state =====
-- No token hash in output.
create function public.calendar_state()
returns table (
  calendar_id text, status text, sync_token text, channel_id text, channel_resource_id text,
  channel_expires_at timestamptz, last_synced_at timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select c.calendar_id, c.status, c.sync_token, c.channel_id, c.channel_resource_id, c.channel_expires_at, c.last_synced_at
  from public.calendar_connections c where c.id = 1;
$$;

-- New connection: forget old sync token so next sync is full.
create function public.calendar_connect(p_calendar_id text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if coalesce(p_calendar_id, '') = '' then raise exception 'invalid_input'; end if;
  update public.calendar_connections
  set calendar_id = p_calendar_id, status = 'connected', sync_token = null
  where id = 1;
end;
$$;

create function public.calendar_set_status(p_status text) returns void
language sql volatile security definer set search_path = ''
as $$
  update public.calendar_connections set status = p_status where id = 1;
$$;

-- Channel token stored as sha256 only; Google echoes it in X-Goog-Channel-Token.
create function public.calendar_save_channel(
  p_channel_id text, p_resource_id text, p_token text, p_expires_at timestamptz
) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if coalesce(p_channel_id, '') = '' or coalesce(p_resource_id, '') = '' or coalesce(p_token, '') = '' then
    raise exception 'invalid_input';
  end if;
  update public.calendar_connections
  set channel_id = p_channel_id, channel_resource_id = p_resource_id,
      channel_token_hash = sha256(convert_to(p_token, 'UTF8')), channel_expires_at = p_expires_at
  where id = 1;
end;
$$;

create function public.calendar_check_channel(p_channel_id text, p_token text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select c.status = 'connected'
       and c.channel_id = p_channel_id
       and c.channel_token_hash = sha256(convert_to(p_token, 'UTF8'))
    from public.calendar_connections c where c.id = 1
  ), false);
$$;

-- ===== inbound apply (one transaction per sync run) =====
-- p_busy:  [{event_id, start, end, all_day}]   untagged opaque events
-- p_removed: event ids cancelled/transparent/declined
-- p_moves: [{booking_id, event_id, start, end}] tagged events
-- Rules: pending local outbox change wins (no move/cancel). Move conflict = keep + needs_review.
-- Token CAS: saved only on reset or when stored token still = p_prev_token.
create function public.sync_apply_inbound(
  p_calendar_id text, p_reset boolean, p_prev_token text, p_next_token text,
  p_busy jsonb, p_removed text[], p_moves jsonb
) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_conn      public.calendar_connections%rowtype;
  v_tz        text;
  v_busy_del  int := 0;
  v_busy_up   int := 0;
  v_cancelled int := 0;
  v_moved     int := 0;
  v_conflicts int := 0;
  v_saved     boolean;
  v_origin    text := coalesce(current_setting('app.sync_origin', true), '');
  m           record;
begin
  select * into v_conn from public.calendar_connections where id = 1 for update; -- serialize runs
  if v_conn.calendar_id is distinct from p_calendar_id then raise exception 'calendar_mismatch'; end if;
  select timezone into v_tz from public.booking_settings where id = 1;

  -- Writes below must not echo back to Google. Restored before return (scoped to this call).
  perform set_config('app.sync_origin', 'google', true);

  if p_reset then
    delete from public.external_busy;
  end if;

  delete from public.external_busy
  where calendar_id = p_calendar_id and external_event_id = any(coalesce(p_removed, '{}'));
  get diagnostics v_busy_del = row_count;

  insert into public.external_busy as x (calendar_id, external_event_id, during)
  select p_calendar_id, e->>'event_id',
    case when (e->>'all_day')::boolean
      then tstzrange(((e->>'start')::date)::timestamp at time zone v_tz, ((e->>'end')::date)::timestamp at time zone v_tz, '[)')
      else tstzrange((e->>'start')::timestamptz, (e->>'end')::timestamptz, '[)')
    end
  from jsonb_array_elements(coalesce(p_busy, '[]')) as e
  where (e->>'end') > (e->>'start')
  on conflict (calendar_id, external_event_id) do update set during = excluded.during, updated_at = now();
  get diagnostics v_busy_up = row_count;

  update public.bookings b
  set status = 'cancelled', cancelled_at = now()
  where b.status = 'confirmed'
    and (b.external_event_id = any(coalesce(p_removed, '{}')) or replace(b.id::text, '-', '') = any(coalesce(p_removed, '{}')))
    and not exists (select 1 from public.calendar_outbox o where o.booking_id = b.id and o.done_at is null);
  get diagnostics v_cancelled = row_count;

  for m in
    select (e->>'booking_id')::uuid as booking_id, e->>'event_id' as event_id,
           (e->>'start')::timestamptz as start_at, (e->>'end')::timestamptz as end_at
    from jsonb_array_elements(coalesce(p_moves, '[]')) as e
  loop
    begin
      update public.bookings b
      set during = tstzrange(m.start_at, m.end_at, '[)'),
          external_event_id = coalesce(b.external_event_id, m.event_id)
      where b.id = m.booking_id
        and b.status = 'confirmed'
        and not exists (select 1 from public.calendar_outbox o where o.booking_id = b.id and o.done_at is null)
        and (b.during is distinct from tstzrange(m.start_at, m.end_at, '[)') or b.external_event_id is null);
      if found then v_moved := v_moved + 1; end if;
    exception when exclusion_violation or check_violation or data_exception then
      update public.bookings set needs_review = true where id = m.booking_id;
      v_conflicts := v_conflicts + 1;
    end;
  end loop;

  update public.calendar_connections
  set sync_token = p_next_token, last_synced_at = now()
  where id = 1 and (p_reset or sync_token is not distinct from p_prev_token);
  v_saved := found;
  perform set_config('app.sync_origin', v_origin, true);

  return jsonb_build_object(
    'busy_upserted', v_busy_up, 'busy_removed', v_busy_del, 'cancelled', v_cancelled,
    'moved', v_moved, 'conflicts', v_conflicts, 'token_saved', v_saved);
end;
$$;

-- ===== outbox =====
-- Claim due work per booking; 5 min lease via next_attempt_at. Returns current booking state (op is derived).
-- Concurrent claimers may overlap: pushes are idempotent (stable event id).
create function public.outbox_claim(p_limit int default 20, p_now timestamptz default now())
returns table (
  booking_id uuid, max_outbox_id bigint, status text, start_at timestamptz, end_at timestamptz,
  service_name text, client_name text, client_email text, client_phone text, notes text,
  first_visit boolean, external_event_id text
)
language plpgsql volatile security definer set search_path = ''
as $$
begin
  return query
  with due as (
    select o.booking_id as bid, max(o.id) as max_id
    from public.calendar_outbox o
    where o.done_at is null
    group by o.booking_id
    having min(o.next_attempt_at) <= p_now
    order by min(o.next_attempt_at)
    limit greatest(coalesce(p_limit, 20), 1)
  ), leased as (
    update public.calendar_outbox o
    set next_attempt_at = p_now + interval '5 minutes'
    from due
    where o.booking_id = due.bid and o.done_at is null and o.id <= due.max_id
    returning o.booking_id
  )
  select b.id, due.max_id, b.status, lower(b.during), upper(b.during),
         coalesce(s.name->>'en', ''), b.client_name, b.client_email, b.client_phone, b.notes,
         b.first_visit, b.external_event_id
  from due
  join public.bookings b on b.id = due.bid
  join public.services s on s.id = b.service_id
  where exists (select 1 from leased l where l.booking_id = due.bid);
end;
$$;

-- Rows newer than the claim (id > p_max_id) stay pending. external_event_id write fires no outbox trigger.
create function public.outbox_complete(p_booking_id uuid, p_max_id bigint, p_external_event_id text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  update public.calendar_outbox
  set done_at = now(), last_error = null
  where booking_id = p_booking_id and id <= p_max_id and done_at is null;
  if p_external_event_id is not null then
    update public.bookings set external_event_id = p_external_event_id
    where id = p_booking_id and external_event_id is distinct from p_external_event_id;
  end if;
end;
$$;

-- Backoff 2^attempts minutes, capped at 6 h. Retries forever; admin sees last_error.
create function public.outbox_fail(p_booking_id uuid, p_max_id bigint, p_error text, p_now timestamptz default now())
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  update public.calendar_outbox
  set attempts = attempts + 1,
      last_error = left(coalesce(p_error, ''), 500),
      next_attempt_at = p_now + least(power(2, least(attempts + 1, 20)) * interval '1 minute', interval '6 hours')
  where booking_id = p_booking_id and id <= p_max_id and done_at is null;
end;
$$;

-- ===== grants =====
revoke all on function public.rate_limit_allow(text, text, int, int, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.calendar_store_refresh_token(text) from public, anon, authenticated, service_role;
revoke all on function public.calendar_refresh_token() from public, anon, authenticated, service_role;
revoke all on function public.calendar_state() from public, anon, authenticated, service_role;
revoke all on function public.calendar_connect(text) from public, anon, authenticated, service_role;
revoke all on function public.calendar_set_status(text) from public, anon, authenticated, service_role;
revoke all on function public.calendar_save_channel(text, text, text, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.calendar_check_channel(text, text) from public, anon, authenticated, service_role;
revoke all on function public.sync_apply_inbound(text, boolean, text, text, jsonb, text[], jsonb) from public, anon, authenticated, service_role;
revoke all on function public.outbox_claim(int, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.outbox_complete(uuid, bigint, text) from public, anon, authenticated, service_role;
revoke all on function public.outbox_fail(uuid, bigint, text, timestamptz) from public, anon, authenticated, service_role;

grant execute on function public.rate_limit_allow(text, text, int, int, timestamptz) to service_role;
grant execute on function public.calendar_store_refresh_token(text) to service_role;
grant execute on function public.calendar_refresh_token() to service_role;
grant execute on function public.calendar_state() to service_role;
grant execute on function public.calendar_connect(text) to service_role;
grant execute on function public.calendar_set_status(text) to service_role;
grant execute on function public.calendar_save_channel(text, text, text, timestamptz) to service_role;
grant execute on function public.calendar_check_channel(text, text) to service_role;
grant execute on function public.sync_apply_inbound(text, boolean, text, text, jsonb, text[], jsonb) to service_role;
grant execute on function public.outbox_claim(int, timestamptz) to service_role;
grant execute on function public.outbox_complete(uuid, bigint, text) to service_role;
grant execute on function public.outbox_fail(uuid, bigint, text, timestamptz) to service_role;
