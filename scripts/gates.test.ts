/**
 * @vitest-environment node
 * Each gate run twice on a fixture tree: violating (exit 1) and clean (exit 0).
 * A gate never seen failing cannot be told apart from one that cannot fail.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'wc-gate-'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function put(path: string, body: string) {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, body);
}

function gate(name: string) {
  const r = spawnSync(process.execPath, [join(SCRIPTS, name), '--root', root], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

const SRC = 'apps/web/src';

describe('check-size', () => {
  it('fails a component over 300 lines', () => {
    put(`${SRC}/Big.tsx`, 'x\n'.repeat(301));
    expect(gate('check-size.mjs').code).toBe(1);
  });
  it('passes a small component and ignores long tests', () => {
    put(`${SRC}/Small.tsx`, 'x\n');
    put(`${SRC}/Small.test.tsx`, 'x\n'.repeat(400));
    expect(gate('check-size.mjs').code).toBe(0);
  });
  it('fails when it scanned nothing', () => {
    expect(gate('check-size.mjs').code).toBe(1);
  });
});

describe('check-deterministic', () => {
  it('fails on onMutate', () => {
    put(`${SRC}/api.ts`, 'useMutation({ onMutate: () => {} })');
    expect(gate('check-deterministic.mjs').out).toContain('api.ts:1');
  });
  it('passes without it', () => {
    put(`${SRC}/api.ts`, 'useMutation({ onSuccess: () => {} })');
    expect(gate('check-deterministic.mjs').code).toBe(0);
  });
});

describe('check-tokens', () => {
  beforeEach(() => put(`${SRC}/tokens/layout.css`, ':root { --wc-gap: 8px; --mds-space-4: 1rem; --mds-bp-lg: 1024px; }'));

  it.each([
    ['raw hex', '.a { color: #fff; }'],
    ['raw rgb', '.a { color: rgb(0 0 0); }'],
    ['raw length', '.a { padding: 12px; }'],
    ['undeclared token', '.a { padding: var(--mds-space-99); }'],
    ['media query off the breakpoint scale', '@media (width >= 900px) { .a { margin: 0; } }'],
  ])('fails on %s', (_label, css) => {
    put(`${SRC}/A.module.css`, css);
    expect(gate('check-tokens.mjs').code).toBe(1);
  });

  it('passes tokens, 0, hairlines and values in comments', () => {
    put(`${SRC}/A.module.css`, '/* 32px, #fff */ .a { padding: var(--mds-space-4); gap: var(--wc-gap); border: 1px solid; margin: 0; }');
    expect(gate('check-tokens.mjs').code).toBe(0);
  });

  it('passes a media query on a declared --mds-bp-* value (custom properties cannot sit in @media)', () => {
    put(`${SRC}/A.module.css`, '@media (width >= 1024px) { .a { margin: 0; } }');
    expect(gate('check-tokens.mjs').code).toBe(0);
  });
});

describe('check-budget', () => {
  it('fails over budget', () => {
    put('apps/web/dist/index.html', '<script type="module" crossorigin src="/assets/a.js"></script>');
    const random = Array.from({ length: 400_000 }, () => Math.random().toString(36)[2]).join('');
    put('apps/web/dist/assets/a.js', random);
    expect(gate('check-budget.mjs').code).toBe(1);
  });
  it('passes under budget, counting modulepreloads', () => {
    put('apps/web/dist/index.html', '<script type="module" crossorigin src="/assets/a.js"></script><link rel="modulepreload" crossorigin href="/assets/b.js">');
    put('apps/web/dist/assets/a.js', 'x');
    put('apps/web/dist/assets/b.js', 'y');
    const r = gate('check-budget.mjs');
    expect(r.code).toBe(0);
    expect(r.out).toContain('b.js');
  });
  it('fails without a build', () => {
    expect(gate('check-budget.mjs').code).toBe(1);
  });
});
