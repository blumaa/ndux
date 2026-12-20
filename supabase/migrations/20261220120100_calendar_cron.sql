-- Scheduled calendar jobs: pg_cron -> calendar_cron_tick -> pg_net POST to Edge Function.
-- Vault secrets (set once per project, see RUNBOOK): project_url, cron_secret.
-- Auth header = x-cron-secret (not the service key: pg_net requests are readable in net.http_request_queue).
-- Install skipped where pg_cron/pg_net unavailable (local Homebrew test DB). Hosted Supabase ships both.

-- POST {project_url}/functions/v1/{name}. Null = config missing (notice, no request).
create function public._invoke_edge_function(p_name text) returns bigint
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_url    text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cron_secret';
  if v_url is null or v_secret is null then
    raise notice 'vault secrets project_url/cron_secret missing: % not invoked', p_name;
    return null;
  end if;
  return net.http_post(
    url := rtrim(v_url, '/') || '/functions/v1/' || p_name,
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
    timeout_milliseconds := 60000
  );
end;
$$;

-- Gate in SQL so idle minutes cost no Edge invocation.
create function public.calendar_cron_tick(p_job text) returns bigint
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_connected boolean;
  v_n         bigint;
begin
  if p_job = 'prune' then
    delete from public.rate_limits where window_start < now() - interval '2 days';
    get diagnostics v_n = row_count;
    return v_n;
  end if;
  if p_job not in ('outbound', 'inbound', 'renew') then raise exception 'invalid_input'; end if;

  select status = 'connected' into v_connected from public.calendar_connections where id = 1;
  if not coalesce(v_connected, false) then return null; end if;

  if p_job = 'outbound' then
    if not exists (select 1 from public.calendar_outbox where done_at is null and next_attempt_at <= now()) then
      return null;
    end if;
    return public._invoke_edge_function('sync-outbound');
  elsif p_job = 'inbound' then
    return public._invoke_edge_function('sync-inbound');
  else
    return public._invoke_edge_function('calendar-renew');
  end if;
end;
$$;

-- cron.schedule with an existing job name updates it: safe to rerun.
create function public.calendar_cron_install() returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform cron.schedule('calendar-outbound', '* * * * *', $j$select public.calendar_cron_tick('outbound')$j$);
  perform cron.schedule('calendar-inbound', '*/10 * * * *', $j$select public.calendar_cron_tick('inbound')$j$);
  perform cron.schedule('calendar-renew', '17 3 * * *', $j$select public.calendar_cron_tick('renew')$j$);
  perform cron.schedule('rate-limit-prune', '41 3 * * *', $j$select public.calendar_cron_tick('prune')$j$);
end;
$$;

revoke all on function public._invoke_edge_function(text) from public, anon, authenticated, service_role;
revoke all on function public.calendar_cron_tick(text) from public, anon, authenticated, service_role;
revoke all on function public.calendar_cron_install() from public, anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron')
     and exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_cron with schema pg_catalog;
    create extension if not exists pg_net with schema extensions;
    perform public.calendar_cron_install();
  else
    raise notice 'pg_cron/pg_net unavailable: calendar cron not installed';
  end if;
end;
$$;
