-- Google Calendar sync: state + outbox. Edge Functions live elsewhere.
-- Refresh token is NOT stored here. Supabase Vault secret name: google_refresh_token.

create table public.calendar_connections (
  id                  int primary key default 1 check (id = 1),
  provider            text not null default 'google' check (provider in ('google')),
  calendar_id         text not null default '',
  sync_token          text,
  channel_id          text,
  channel_resource_id text,
  channel_token_hash  bytea,
  channel_expires_at  timestamptz,
  last_synced_at      timestamptz,
  status              text not null default 'disconnected' check (status in ('disconnected', 'connected', 'reauth_required')),
  updated_at          timestamptz not null default now()
);
insert into public.calendar_connections (id) values (1);

create table public.calendar_outbox (
  id              bigserial primary key,
  booking_id      uuid not null references public.bookings (id) on delete cascade,
  op              text not null check (op in ('upsert', 'delete')),
  attempts        int not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error      text,
  done_at         timestamptz,
  created_at      timestamptz not null default now()
);
create index calendar_outbox_pending_idx on public.calendar_outbox (next_attempt_at) where done_at is null;

create trigger set_updated_at before update on public.calendar_connections
  for each row execute function public.set_updated_at();

-- Sync function sets `set_config('app.sync_origin', 'google', true)` before writing bookings: no echo to Google.
create function public.enqueue_calendar_op() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(current_setting('app.sync_origin', true), '') = 'google' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status = 'confirmed' then
      insert into public.calendar_outbox (booking_id, op) values (new.id, 'upsert');
    end if;
  elsif new.status = 'cancelled' and old.status <> 'cancelled' then
    insert into public.calendar_outbox (booking_id, op) values (new.id, 'delete');
  elsif new.status = 'confirmed' then
    insert into public.calendar_outbox (booking_id, op) values (new.id, 'upsert');
  end if;
  return new;
end;
$$;
revoke all on function public.enqueue_calendar_op() from public, anon, authenticated, service_role;

create trigger bookings_calendar_outbox
  after insert or update of during, status, service_id, client_name on public.bookings
  for each row execute function public.enqueue_calendar_op();

alter table public.calendar_connections enable row level security;
alter table public.calendar_outbox enable row level security;

-- Writes: service role only (Edge Functions).
create policy "calendar_connections: admin read" on public.calendar_connections
  for select to authenticated using ((select public.is_admin()));
create policy "calendar_outbox: admin read" on public.calendar_outbox
  for select to authenticated using ((select public.is_admin()));
