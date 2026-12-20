-- Profiles + admin check. Admins provisioned by SQL/service role only; no self-signup role change.

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- SECURITY DEFINER: reads profiles without tripping profiles RLS. Empty search_path per Supabase lint.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  )
$$;

create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

-- No insert/update/delete policy: only service role (BYPASSRLS) changes roles.

-- Shared trigger fn for every table with updated_at.
create function public.set_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
