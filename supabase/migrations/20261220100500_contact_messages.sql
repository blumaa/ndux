-- Contact inbox. Anon writes only through submit_contact (validates, honeypot, per-email throttle).

create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name       text not null,
  email      text not null,
  phone      text not null default '',
  message    text not null,
  read       boolean not null default false
);
create index contact_messages_email_idx on public.contact_messages (email, created_at desc);

alter table public.contact_messages enable row level security;

create policy "contact_messages: admin all" on public.contact_messages
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Errors are stable codes in the message; UI maps them to i18n keys.
create function public.submit_contact(
  p_name text, p_email text, p_phone text, p_message text, p_website text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  -- Honeypot: bots fill the hidden field. Pretend success, store nothing.
  if coalesce(p_website, '') <> '' then
    return;
  end if;

  if length(trim(coalesce(p_name, ''))) not between 1 and 120 then
    raise exception 'invalid_name';
  end if;
  if length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_email';
  end if;
  if length(coalesce(p_phone, '')) > 40 then
    raise exception 'invalid_phone';
  end if;
  if length(trim(coalesce(p_message, ''))) not between 1 and 5000 then
    raise exception 'invalid_message';
  end if;

  if (select count(*) from public.contact_messages
      where email = v_email and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited';
  end if;

  insert into public.contact_messages (name, email, phone, message)
  values (trim(p_name), v_email, trim(coalesce(p_phone, '')), trim(p_message));
end;
$$;

revoke execute on function public.submit_contact(text, text, text, text, text) from public;
grant execute on function public.submit_contact(text, text, text, text, text) to anon, authenticated;
