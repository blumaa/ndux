import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOOKING_RESOURCES, RESOURCES, bookingSettings, settings } from './configs';

// Guard: every admin field is a real column. A typo here = silent failed save in production.
const MIGRATIONS = join(__dirname, '../../../../../../supabase/migrations');
const sql = readdirSync(MIGRATIONS)
  .filter((f) => f.endsWith('.sql'))
  .map((f) => readFileSync(join(MIGRATIONS, f), 'utf8'))
  .join('\n');

function columns(table: string): Set<string> {
  const cols = new Set<string>();
  const create = new RegExp(`create table public\\.${table} \\(([\\s\\S]*?)\\n\\);`).exec(sql);
  for (const line of create?.[1]?.split('\n') ?? []) {
    const m = /^\s+([a-z_]+)\s/.exec(line);
    if (m?.[1]) cols.add(m[1]);
  }
  for (const m of sql.matchAll(new RegExp(`alter table public\\.${table}([\\s\\S]*?);`, 'g'))) {
    for (const c of m[1]?.matchAll(/add column\s+([a-z_]+)/g) ?? []) if (c[1]) cols.add(c[1]);
  }
  return cols;
}

describe.each([...RESOURCES, ...BOOKING_RESOURCES, settings, bookingSettings].map((r) => [r.id, r] as const))('%s config', (_id, config) => {
  const cols = columns(config.table);

  it('table exists', () => expect(cols.size).toBeGreaterThan(0));

  it('fields, key and parent are columns', () => {
    const names = [config.key, ...config.fields.map((f) => f.name)];
    if (config.parent) names.push(config.parent.column);
    if (config.sortable) names.push('sort');
    expect(names.filter((n) => !cols.has(n))).toEqual([]);
  });
});

it('resource ids are unique', () => {
  const ids = [...RESOURCES, ...BOOKING_RESOURCES].map((r) => r.id);
  expect(new Set(ids).size).toBe(ids.length);
});
