// Shared gate plumbing. `--root <dir>` points a gate at a fixture tree: only way gates.test.ts can watch it fail.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const flag = process.argv.indexOf('--root');
export const ROOT = flag > -1 ? resolve(process.argv[flag + 1]) : fileURLToPath(new URL('../..', import.meta.url));
export const APP = join(ROOT, 'apps/web/src');

export function scan(dir, endings) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return entry === 'node_modules' ? [] : scan(path, endings);
    return endings.some((e) => path.endsWith(e)) ? [path] : [];
  });
}

export const read = (path) => readFileSync(path, 'utf8');
export const rel = (path) => relative(ROOT, path);

/** Prints result, sets exit code. A gate that scanned nothing fails: an empty pass is a broken path. */
export function report({ name, violations, scanned, ok, fix }) {
  if (scanned === 0) {
    console.error(`✗ ${name}: scanned 0 files under ${rel(APP) || APP}`);
    process.exitCode = 1;
    return;
  }
  if (violations.length === 0) {
    console.log(`✓ ${ok} (${scanned} files)`);
    return;
  }
  console.error(`✗ ${name}`);
  for (const v of violations) console.error(`  ${v.file}${v.line ? `:${v.line}` : ''}  ${v.detail}`);
  console.error(`  fix: ${fix}`);
  process.exitCode = 1;
}
