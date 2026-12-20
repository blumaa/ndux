#!/usr/bin/env node
// pnpm test:sql: replay every migration into a throwaway local database, run SQL suite.
// No Docker here; supabase/tests/_shim.sql stands in for platform objects.
// Env: PGBIN / PGHOST / PGPORT / PGUSER, TEST_DATABASE (default wildcrocus_test).
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { bin, fail, psql, replayInto, run, testsDir } from './pg.mjs';

const DB = process.env.TEST_DATABASE ?? 'wildcrocus_test';
const only = process.argv[2];

const dropped = run(bin('dropdb'), ['--if-exists', DB]);
if (!dropped.ok) fail(`dropdb ${DB}`, dropped.out);
const created = run(bin('createdb'), [DB]);
if (!created.ok) fail(`createdb ${DB}: is Postgres running?`, created.out);

const migrations = replayInto(DB);
process.stdout.write(`migrations replayed: ${migrations.length}\n`);

const assert = psql(DB, ['-f', join(testsDir, '_assert.sql')]);
if (!assert.ok) fail('_assert.sql', assert.out);

// Each file runs in a transaction that is always rolled back: no teardown, no leaks.
const specs = readdirSync(testsDir)
  .filter((f) => f.endsWith('.test.sql'))
  .filter((f) => !only || f.includes(only))
  .sort();
if (specs.length === 0) fail('no *.test.sql files', testsDir);

let passed = 0;
for (const file of specs) {
  const r = psql(DB, ['-f', '-'], `BEGIN;\n\\i ${join(testsDir, file)}\nROLLBACK;\n`);
  if (!r.ok) {
    const failed = r.out.split('\n').find((l) => l.includes('not ok - '));
    fail(file, failed ?? r.out);
  }
  const count = (r.out.match(/NOTICE: {2}ok - /g) ?? []).length;
  if (count === 0) fail(file, 'zero assertions ran');
  passed += count;
  process.stdout.write(`  ${file}: ${count} passed\n`);
}
process.stdout.write(`\nSQL suite: ${specs.length} file(s), ${passed} assertion(s) passed\n`);
