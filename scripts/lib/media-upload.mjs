// Pure helpers for import-images: plan bucket paths, build Storage REST upsert requests.
import { readdirSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

const TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

export function contentType(name) {
  const type = TYPES[extname(name).toLowerCase()];
  if (!type) throw new Error(`unknown media type: ${name}`);
  return type;
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.')) return [];
    const full = join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });
}

/** Every file under root, keyed by its bucket path (posix, relative to root). */
export function planUploads(root) {
  return walk(root)
    .map((file) => ({ path: relative(root, file).split(sep).join('/'), file, contentType: contentType(file) }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

/** Supabase docs: new keys (sb_secret_) are not JWTs, so apikey only; legacy service_role JWT also as Bearer. */
function authHeaders(key) {
  return key.startsWith('sb_') ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
}

/** POST {url}/storage/v1/object/media/{path}, upsert, long cache (paths are stable names). */
export function uploadRequest(supabaseUrl, secretKey, item) {
  const base = supabaseUrl.replace(/\/+$/, '');
  const path = item.path.split('/').map(encodeURIComponent).join('/');
  return {
    url: `${base}/storage/v1/object/media/${path}`,
    headers: {
      ...authHeaders(secretKey),
      'content-type': item.contentType,
      'x-upsert': 'true',
      'cache-control': 'max-age=31536000',
    },
  };
}
