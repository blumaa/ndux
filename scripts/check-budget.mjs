// Public entry JS budget: entry script + its modulepreloads from built index.html, gzipped.
// Admin, booking calendar and page chunks are lazy and excluded on purpose.
// 175 KB: react-dom + react-router ≈ 90 KB gz floor, + supabase-js, i18next, MDS. See docs/PLAN.md D-budget.
import { existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { ROOT, read } from './lib/gate.mjs';

const LIMIT_KB = 175;
const DIST = join(ROOT, 'apps/web/dist');
const html = join(DIST, 'index.html');
if (!existsSync(html)) {
  console.error('✗ budget: apps/web/dist/index.html missing, run pnpm build first');
  process.exit(1);
}
const doc = read(html);
const srcs = [
  ...doc.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g),
  ...doc.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g),
].map((m) => m[1]);
if (srcs.length === 0) {
  console.error('✗ budget: no entry script found in dist/index.html');
  process.exit(1);
}
const sizes = srcs.map((src) => ({ src, kb: gzipSync(read(join(DIST, src))).length / 1024 }));
const total = sizes.reduce((sum, s) => sum + s.kb, 0);
for (const s of sizes) console.log(`  ${s.kb.toFixed(1).padStart(6)} KB  ${s.src}`);
if (total > LIMIT_KB) {
  console.error(`✗ public entry ${total.toFixed(1)} KB gz > ${LIMIT_KB} KB budget`);
  process.exitCode = 1;
} else {
  console.log(`✓ public entry ${total.toFixed(1)} KB gz ≤ ${LIMIT_KB} KB`);
}
