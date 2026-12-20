import { env } from './env';

// Storage `media` bucket, public. No paid image transforms: import + admin upload store two sizes,
// `<name>.<ext>` (long edge 2048) and `<name>-640.<ext>`. See scripts/import-images.mjs.
export const THUMB_WIDTH = 640;
export const FULL_WIDTH = 2048;

const base = env.demo ? '/demo/media/' : `${env.supabaseUrl}/storage/v1/object/public/media/`;

export function thumbPath(path: string): string {
  return path.replace(/(\.[a-z0-9]+)$/i, `-${THUMB_WIDTH}$1`);
}

export function mediaUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('/')) return path;
  return base + path.split('/').map(encodeURIComponent).join('/');
}

export function mediaSrcSet(path: string): string {
  if (!path || path.startsWith('/')) return '';
  return `${mediaUrl(thumbPath(path))} ${THUMB_WIDTH}w, ${mediaUrl(path)} ${FULL_WIDTH}w`;
}
