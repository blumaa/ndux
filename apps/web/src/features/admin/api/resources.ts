import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { getSupabase } from '@/lib/supabase';
import type { ResourceConfig, Row } from '../resources/types';

/* Generic CRUD over RLS "admin all" policies. Every write ends in .select().single():
   an RLS-refused write returns 0 rows, which .single() turns into an error instead of a silent 204. */

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export async function listRows(config: ResourceConfig): Promise<Row[]> {
  const order = config.sortable ? { column: 'sort', ascending: true } : config.orderBy;
  let query = getSupabase().from(config.table).select('*');
  if (order) query = query.order(order.column, { ascending: order.ascending, nullsFirst: true });
  const { data, error } = await query;
  fail(error);
  return (data ?? []) as Row[];
}

export async function saveRow(config: ResourceConfig, row: Row, originalKey?: unknown): Promise<Row> {
  const table = getSupabase().from(config.table);
  const query =
    originalKey === undefined
      ? table.insert(row)
      : table.update(row).eq(config.key, originalKey as string); // key may change (slug rename): match the old one
  const { data, error } = await query.select().single();
  fail(error);
  return data as Row;
}

export async function removeRow(config: ResourceConfig, key: unknown): Promise<void> {
  const { error } = await getSupabase().from(config.table).delete().eq(config.key, key as string).select().single();
  fail(error);
}

export async function reorderRows(config: ResourceConfig, keys: string[]): Promise<void> {
  const { error } = await getSupabase().rpc('admin_reorder', { p_table: config.table, p_keys: keys });
  fail(error);
}

/** Admin list changed + public cache stale. Public visitors fetch fresh on their next load. */
function invalidate(client: QueryClient, config: ResourceConfig) {
  return Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.admin.table(config.table) }),
    client.invalidateQueries({ queryKey: queryKeys.siteContent }),
  ]);
}

export function useRows(config: ResourceConfig) {
  return useQuery({ queryKey: queryKeys.admin.table(config.table), queryFn: () => listRows(config) });
}

export function useSaveRow(config: ResourceConfig) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ row, originalKey }: { row: Row; originalKey?: unknown }) => saveRow(config, row, originalKey),
    onSuccess: () => invalidate(client, config),
  });
}

export function useRemoveRow(config: ResourceConfig) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (key: unknown) => removeRow(config, key),
    onSuccess: () => invalidate(client, config),
  });
}

export function useReorder(config: ResourceConfig) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (keys: string[]) => reorderRows(config, keys),
    onSuccess: () => invalidate(client, config),
  });
}
