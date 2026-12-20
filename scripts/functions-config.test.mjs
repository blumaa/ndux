// Every Edge Function must be declared in supabase/config.toml with the shared import map
// (deploy bundles each function alone; without it bare `@supabase/supabase-js` fails to resolve)
// and verify_jwt=false (functions check auth themselves: Turnstile, admin JWT, cron secret, channel token).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const fnDir = join(root, 'supabase/functions');
const config = readFileSync(join(root, 'supabase/config.toml'), 'utf8');

const functions = readdirSync(fnDir).filter(
  (name) => !name.startsWith('_') && statSync(join(fnDir, name)).isDirectory(),
);

function section(name) {
  const match = config.match(new RegExp(`^\\[functions\\.${name}\\]\\n((?:(?!\\[).*\\n?)*)`, 'm'));
  return match?.[1] ?? '';
}

describe('supabase/config.toml functions', () => {
  it('finds the functions', () => {
    expect(functions.length).toBeGreaterThan(0);
  });

  it.each(functions)('%s uses the shared import map and own auth', (name) => {
    const body = section(name);
    expect(body, `add [functions.${name}] to config.toml`).toContain('verify_jwt = false');
    expect(body).toContain('import_map = "./functions/deno.json"');
  });
});
