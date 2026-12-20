// Shared Postgres plumbing for db scripts (pattern from comphq-v3 tools/pg.mjs).
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const migrationsDir = join(root, 'supabase/migrations');
export const testsDir = join(root, 'supabase/tests');

// PGBIN points at a specific install; client must be >= server.
export function bin(name) {
  const dir = process.env.PGBIN;
  return dir ? join(dir, name) : name;
}

// RAISE NOTICE goes to stderr, results to stdout: keep both.
export function run(cmd, args, input) {
  const r = spawnSync(cmd, args, { input, encoding: 'utf8' });
  return { ok: r.status === 0, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

export function psql(target, args, input) {
  const conn = target.startsWith('postgres') ? [target] : ['-d', target];
  return run(bin('psql'), [...conn, '-v', 'ON_ERROR_STOP=1', '-q', '--no-psqlrc', ...args], input);
}

export function fail(label, out) {
  process.stderr.write(`\n✖ ${label}\n${String(out).trim()}\n`);
  process.exit(1);
}

export function migrationFiles() {
  return readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
}

// Shim (platform objects) then every migration, filename order.
export function replayInto(db) {
  const shim = psql(db, ['-f', join(testsDir, '_shim.sql')]);
  if (!shim.ok) fail('_shim.sql', shim.out);
  const files = migrationFiles();
  for (const file of files) {
    const r = psql(db, ['-f', join(migrationsDir, file)]);
    if (!r.ok) fail(`migration ${file}`, r.out);
  }
  return files;
}
