#!/usr/bin/env node
// pnpm demo:data: replay migrations into local Postgres, dump site_content() as anon sees it,
// resize seed images. Feeds `pnpm dev:demo` (no backend) and the content fixture tests.
// Outputs: apps/web/src/api/__fixtures__/site-content.json (committed), apps/web/public/demo/media (gitignored).
import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bin, fail, psql, replayInto, root, run } from './pg.mjs';
import { variants } from './lib/resize.mjs';

const DB = process.env.DEMO_DATABASE ?? 'wildcrocus_demo';

run(bin('dropdb'), ['--if-exists', DB]);
const created = run(bin('createdb'), [DB]);
if (!created.ok) fail(`createdb ${DB}: is Postgres running?`, created.out);
replayInto(DB);

const dump = psql(DB, ['-t', '-A'], 'SET ROLE anon;\nSELECT public.site_content();\n');
if (!dump.ok) fail('site_content()', dump.out);
const content = JSON.parse(dump.out.trim());
const fixture = join(root, 'apps/web/src/api/__fixtures__/site-content.json');
writeFileSync(fixture, `${JSON.stringify(content, null, 2)}\n`);
process.stdout.write(`wrote ${fixture}\n`);

const media = join(root, 'apps/web/public/demo/media/site');
rmSync(media, { recursive: true, force: true });
const src = join(root, 'supabase/seed-media');
for (const file of readdirSync(src).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))) {
  variants(join(src, file), media);
}
process.stdout.write(`resized seed media into ${media}\n`);
run(bin('dropdb'), ['--if-exists', DB]);
