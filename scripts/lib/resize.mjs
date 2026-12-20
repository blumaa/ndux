// Two stored sizes per image (no paid Supabase transforms): long edge 2048 + 640 thumb.
// macOS `sips` (built in). `sips -Z` scales up too, so small originals are copied as-is.
import { copyFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { run } from '../pg.mjs';

export const FULL = 2048;
export const THUMB = 640;

function longEdge(file) {
  const r = run('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file]);
  if (!r.ok) throw new Error(`sips cannot read ${file}: ${r.out}`);
  const nums = [...r.out.matchAll(/pixel(?:Width|Height): (\d+)/g)].map((m) => Number(m[1]));
  return Math.max(...nums);
}

function fit(src, dest, max) {
  mkdirSync(dirname(dest), { recursive: true });
  if (longEdge(src) <= max) return copyFileSync(src, dest);
  const r = run('sips', ['-Z', String(max), src, '--out', dest]);
  if (!r.ok) throw new Error(`sips resize ${src}: ${r.out}`);
}

/** Writes <outDir>/<name><ext> and <outDir>/<name>-640<ext>. Returns both paths. */
export function variants(src, outDir) {
  const ext = extname(src);
  const name = basename(src, ext);
  const full = join(outDir, `${name}${ext}`);
  const thumb = join(outDir, `${name}-${THUMB}${ext}`);
  fit(src, full, FULL);
  fit(src, thumb, THUMB);
  return { full, thumb };
}
