-- admin_reorder(table, keys): sort = position in keys. One call, one transaction: no half-reordered list.
-- Security invoker: RLS "admin all" still applies. Explicit check reports refusal (RLS-blocked update = silent 0 rows).
-- Whitelist maps table -> key column; format(%I) quotes both, so no injection via p_table.

create function public.admin_reorder(p_table text, p_keys text[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_key_col text;
  v_updated int;
begin
  if not (select public.is_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_key_col := case p_table
    when 'pages' then 'slug'
    when 'page_sections' then 'id'
    when 'services' then 'id'
    when 'price_groups' then 'id'
    when 'price_items' then 'id'
    when 'benefit_groups' then 'id'
    when 'testimonials' then 'id'
    when 'faqs' then 'id'
    when 'credentials' then 'id'
    when 'classes' then 'id'
  end;
  if v_key_col is null then
    raise exception 'not_sortable: %', p_table;
  end if;

  execute format(
    'update public.%I t set sort = k.ord - 1 from unnest($1) with ordinality as k(key, ord) where t.%I::text = k.key',
    p_table, v_key_col)
  using p_keys;
  get diagnostics v_updated = row_count;

  if v_updated <> coalesce(array_length(p_keys, 1), 0) then
    raise exception 'unknown_key';
  end if;
end;
$$;

revoke execute on function public.admin_reorder(text, text[]) from public, anon;
grant execute on function public.admin_reorder(text, text[]) to authenticated;
