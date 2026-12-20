import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import type { Lang } from '@/lib/i18n/lang';
import type { CopyRow } from '@/lib/i18n/siteCopy';
import { getSupabase } from '@/lib/supabase';

const TABLE = 'site_copy';

export async function listCopy(): Promise<CopyRow[]> {
  const { data, error } = await getSupabase().from(TABLE).select('key, lang, value');
  if (error) throw new Error(error.message);
  return data as CopyRow[];
}

/** Blank value = delete the override (bundled string shows again). Else upsert on (key, lang). */
export async function saveCopy(key: string, lang: Lang, value: string): Promise<void> {
  const table = getSupabase().from(TABLE);
  const { error } =
    value.trim() === ''
      ? await table.delete().eq('key', key).eq('lang', lang)
      : await table.upsert({ key, lang, value }, { onConflict: 'key,lang' }).select().single();
  if (error) throw new Error(error.message);
}

export function useCopy() {
  return useQuery({ queryKey: queryKeys.admin.table(TABLE), queryFn: listCopy });
}

export function useSaveCopy() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (changes: { key: string; lang: Lang; value: string }[]) => {
      for (const { key, lang, value } of changes) await saveCopy(key, lang, value);
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.admin.table(TABLE) }),
        client.invalidateQueries({ queryKey: queryKeys.siteContent }),
      ]),
  });
}
