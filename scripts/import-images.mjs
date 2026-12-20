#!/usr/bin/env node
// pnpm media:import: resize supabase/seed-media (2048 + 640) and upsert into Storage bucket `media`
// under site/<name>. Paths match the content seed. User runs it against the hosted project.
// Env: SUPABASE_URL + SUPABASE_SECRET_KEY (sb_secret_...) or legacy SUPABASE_SERVICE_ROLE_KEY.
// Secret key bypasses RLS: pass inline, never commit it.
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fail, root } from './pg.mjs';
import { variants } from './lib/resize.mjs';
import { planUploads, uploadRequest } from './lib/media-upload.mjs';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) fail('missing env', 'Set SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY).');

const out = mkdtempSync(join(tmpdir(), 'wc-media-'));
try {
  const src = join(root, 'supabase/seed-media');
  for (const file of readdirSync(src).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))) {
    variants(join(src, file), join(out, 'site'));
  }
  for (const item of planUploads(out)) {
    const req = uploadRequest(url, key, item);
    const res = await fetch(req.url, { method: 'POST', headers: req.headers, body: readFileSync(item.file) });
    if (!res.ok) fail(`upload ${item.path}: HTTP ${res.status}`, await res.text());
    process.stdout.write(`uploaded ${item.path}\n`);
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}
