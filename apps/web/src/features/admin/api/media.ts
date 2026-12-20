import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { thumbPath } from '@/lib/media';
import { getSupabase } from '@/lib/supabase';
import { mediaName, resizeImage } from '../lib/resize';

const BUCKET = 'media';
const THUMB = /-640\.[a-z0-9]+$/i;

export interface MediaItem {
  path: string;
  createdAt: string | null;
}

export async function listMedia(): Promise<MediaItem[]> {
  const { data, error } = await getSupabase()
    .storage.from(BUCKET)
    .list('', { limit: 1000, sortBy: { column: 'created_at', order: 'desc' } });
  if (error) throw new Error(error.message);
  return (data ?? [])
    .filter((o) => o.id !== null && !THUMB.test(o.name)) // id null = folder placeholder
    .map((o) => ({ path: o.name, createdAt: o.created_at ?? null }));
}

export async function uploadMedia(file: File): Promise<string> {
  const { full, thumb } = await resizeImage(file);
  const path = mediaName(file.name, crypto.randomUUID().slice(0, 8));
  const bucket = getSupabase().storage.from(BUCKET);
  const opts = { contentType: 'image/webp', cacheControl: '31536000', upsert: false };
  const a = await bucket.upload(path, full, opts);
  if (a.error) throw new Error(a.error.message);
  const b = await bucket.upload(thumbPath(path), thumb, opts);
  if (b.error) throw new Error(b.error.message);
  return path;
}

export async function removeMedia(path: string): Promise<void> {
  const { error } = await getSupabase().storage.from(BUCKET).remove([path, thumbPath(path)]);
  if (error) throw new Error(error.message);
}

export function useMedia() {
  return useQuery({ queryKey: queryKeys.admin.media, queryFn: listMedia });
}

export function useUploadMedia() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: uploadMedia,
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.admin.media }),
  });
}

export function useRemoveMedia() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: removeMedia,
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.admin.media }),
  });
}
