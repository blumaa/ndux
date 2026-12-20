-- Booking engine: tables. Zone SSOT = booking_settings.timezone.
-- Weekday = extract(dow): 0=Sun .. 6=Sat. Window times are local wall clock in booking_settings.timezone.

create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ===== settings (singleton) =====
create table public.booking_settings (
  id                    int primary key default 1 check (id = 1),
  timezone              text not null default 'America/Chicago'
                        check (now() at time zone timezone is not null), -- invalid zone raises
  min_notice_minutes    int not null default 1440 check (min_notice_minutes >= 0),
  horizon_days          int not null default 60 check (horizon_days between 1 and 730),
  slot_step_minutes     int not null default 15 check (slot_step_minutes between 5 and 240),
  cancel_cutoff_minutes int not null default 1440 check (cancel_cutoff_minutes >= 0),
  policy                public.localized,
  booking_enabled       boolean not null default true,
  updated_at            timestamptz not null default now()
);

insert into public.booking_settings (id, policy) values (1, jsonb_build_object(
  'en', 'Cancel or reschedule at least 24 hours before your appointment, using the link in your confirmation. Later changes: please call or text. Late cancellations and no-shows may be charged.',
  'es', 'Cancele o reprograme al menos 24 horas antes de su cita, con el enlace de su confirmación. Para cambios posteriores, llame o envíe un mensaje de texto. Las cancelaciones tardías y las ausencias pueden tener cargo.'));

-- ===== services: bookable fields =====
-- duration null = not bookable. Buffers sit around the service time, block others, may leave opening hours.
alter table public.services
  add column duration_minutes      int check (duration_minutes > 0),
  add column price_cents           int check (price_cents >= 0),
  add column buffer_before_minutes int not null default 0 check (buffer_before_minutes >= 0),
  add column buffer_after_minutes  int not null default 15 check (buffer_after_minutes >= 0),
  add column bookable              boolean not null default false,
  add constraint services_bookable_needs_duration check (not bookable or duration_minutes is not null);

-- Price items: 60 min bodywork 10000; coaching initial 60 min 12000. Others (reiki, cupping, etc) stay off.
update public.services set duration_minutes = 60, price_cents = 10000, bookable = true
  where slug in ('whole-being-massage', 'shiatsu-bodywork');
update public.services set duration_minutes = 60, price_cents = 12000, bookable = true
  where slug = 'mind-body-coaching';

-- ===== opening hours =====
-- Placeholder hours. Nicole sets real ones in admin.
create table public.weekly_hours (
  id         uuid primary key default gen_random_uuid(),
  weekday    int not null check (weekday between 0 and 6),
  start_time time not null,
  end_time   time not null,
  check (end_time > start_time),
  updated_at timestamptz not null default now()
);
create index weekly_hours_weekday_idx on public.weekly_hours (weekday);

insert into public.weekly_hours (weekday, start_time, end_time) values
  (2, '10:00', '18:00'), (3, '10:00', '18:00'), (4, '10:00', '18:00'), (5, '10:00', '18:00'),
  (6, '10:00', '14:00');

-- Replaces weekly hours for that local date. closed = no times; open = both times.
create table public.date_overrides (
  day        date primary key,
  closed     boolean not null default false,
  start_time time,
  end_time   time,
  note       text not null default '',
  updated_at timestamptz not null default now(),
  check (
    (closed and start_time is null and end_time is null)
    or (not closed and start_time is not null and end_time is not null and end_time > start_time)
  )
);

create table public.time_off (
  id         uuid primary key default gen_random_uuid(),
  during     tstzrange not null check (not isempty(during) and lower_inc(during) and lower(during) is not null and upper(during) is not null),
  note       text not null default '',
  updated_at timestamptz not null default now()
);
create index time_off_during_idx on public.time_off using gist (during);

-- ===== bookings =====
-- Minutes-only interval math has no DST dependence: safe to declare immutable (generated column needs it).
create function public.booking_blocked(p_during tstzrange, p_before int, p_after int) returns tstzrange
language sql immutable set search_path = ''
as $$
  select tstzrange(lower(p_during) - make_interval(mins => p_before), upper(p_during) + make_interval(mins => p_after), '[)')
$$;

create table public.bookings (
  id                   uuid primary key default gen_random_uuid(),
  service_id           uuid not null references public.services (id),
  during               tstzrange not null check (not isempty(during) and lower(during) is not null and upper(during) is not null),
  buffer_before_minutes int not null default 0 check (buffer_before_minutes >= 0),
  buffer_after_minutes  int not null default 0 check (buffer_after_minutes >= 0),
  blocked              tstzrange generated always as (
                         public.booking_blocked(during, buffer_before_minutes, buffer_after_minutes)
                       ) stored,
  status               text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'completed', 'no_show')),
  source               text not null default 'web' check (source in ('web', 'admin', 'google')),
  client_name          text not null,
  client_email         text not null default '',
  client_phone         text not null default '',
  notes                text not null default '',
  first_visit          boolean not null default false,
  manage_token_hash    bytea unique,
  external_event_id    text,
  needs_review         boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  cancelled_at         timestamptz,
  -- Only confirmed hold time. completed/no_show are past: dropping them from the check is safe.
  constraint bookings_no_overlap exclude using gist (blocked with &&) where (status = 'confirmed')
);
create index bookings_service_idx on public.bookings (service_id);
create index bookings_during_idx on public.bookings using gist (during);
create index bookings_email_idx on public.bookings (client_email);

-- ===== busy blocks mirrored from Google =====
create table public.external_busy (
  id                uuid primary key default gen_random_uuid(),
  calendar_id       text not null,
  external_event_id text not null,
  during            tstzrange not null,
  updated_at        timestamptz not null default now(),
  unique (calendar_id, external_event_id)
);
create index external_busy_during_idx on public.external_busy using gist (during);

-- ===== throttle counters (written only by definer functions) =====
create table public.rate_limits (
  bucket       text not null,
  key_hash     text not null,
  window_start timestamptz not null,
  count        int not null default 0,
  primary key (bucket, key_hash, window_start)
);

do $$
declare t text;
begin
  foreach t in array array['booking_settings', 'weekly_hours', 'date_overrides', 'time_off', 'bookings', 'external_busy'] loop
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
