-- Admin appointments: client identity, client list, private notes, calendar status.

-- ===== client identity =====
-- One person = email, else phone digits, else name. Email already stored lowercased.
alter table public.bookings
  add column client_key text generated always as (
    case
      when client_email <> '' then 'e:' || client_email
      when regexp_replace(client_phone, '\D', '', 'g') <> '' then 'p:' || regexp_replace(client_phone, '\D', '', 'g')
      else 'n:' || lower(trim(client_name))
    end
  ) stored;
create index bookings_client_key_idx on public.bookings (client_key);

-- ===== private notes per client (admin only) =====
create table public.client_notes (
  client_key text primary key check (client_key <> ''),
  note       text not null default '' check (length(note) <= 5000),
  updated_at timestamptz not null default now()
);
alter table public.client_notes enable row level security;
create policy "client_notes: admin all" on public.client_notes for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger set_updated_at before update on public.client_notes
  for each row execute function public.set_updated_at();

-- ===== client list =====
-- p_now injectable for tests. Latest booking wins for name; latest non-empty for email/phone.
create function public.admin_clients(p_now timestamptz default now())
returns table (
  client_key text, name text, email text, phone text,
  bookings int, visits int, no_shows int,
  last_visit timestamptz, next_visit timestamptz, note text
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (select public.is_admin()) then raise exception 'forbidden'; end if;
  return query
  select
    b.client_key,
    (array_agg(b.client_name order by lower(b.during) desc))[1],
    coalesce((array_agg(b.client_email order by lower(b.during) desc) filter (where b.client_email <> ''))[1], ''),
    coalesce((array_agg(b.client_phone order by lower(b.during) desc) filter (where b.client_phone <> ''))[1], ''),
    count(*)::int,
    (count(*) filter (where b.status = 'completed'))::int,
    (count(*) filter (where b.status = 'no_show'))::int,
    max(lower(b.during)) filter (where b.status in ('completed', 'confirmed') and lower(b.during) < p_now),
    min(lower(b.during)) filter (where b.status = 'confirmed' and lower(b.during) >= p_now),
    coalesce(max(n.note), '')
  from public.bookings b
  left join public.client_notes n on n.client_key = b.client_key
  group by b.client_key
  order by max(lower(b.during)) desc;
end;
$$;

-- ===== calendar status for admin (no tokens) =====
create function public.admin_calendar_status()
returns table (
  status text, calendar_id text, last_synced_at timestamptz, channel_expires_at timestamptz,
  pending int, failing int, needs_review int
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (select public.is_admin()) then raise exception 'forbidden'; end if;
  return query
  select c.status, c.calendar_id, c.last_synced_at, c.channel_expires_at,
    (select count(*)::int from public.calendar_outbox o where o.done_at is null),
    (select count(*)::int from public.calendar_outbox o where o.done_at is null and o.last_error is not null),
    (select count(*)::int from public.bookings b where b.needs_review)
  from public.calendar_connections c where c.id = 1;
end;
$$;

-- Admin clears the review flag once checked.
create function public.admin_clear_review(p_id uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not (select public.is_admin()) then raise exception 'forbidden'; end if;
  update public.bookings set needs_review = false where id = p_id;
  if not found then raise exception 'not_found'; end if;
end;
$$;

revoke all on function public.admin_clients(timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.admin_calendar_status() from public, anon, authenticated, service_role;
revoke all on function public.admin_clear_review(uuid) from public, anon, authenticated, service_role;
grant execute on function public.admin_clients(timestamptz) to authenticated;
grant execute on function public.admin_calendar_status() to authenticated;
grant execute on function public.admin_clear_review(uuid) to authenticated;
