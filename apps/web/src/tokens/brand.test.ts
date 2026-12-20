import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { contrast, declarations, resolve } from './color';

/* Brand file vs MDS contract. Both failures are silent in the browser: a forgotten token falls
   through to a mond default, an invented one is read by nothing, a low-contrast pair just ships. */

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));

const brand = readFileSync(join(here, 'brand-wildcrocus.css'), 'utf8');
const contract = readFileSync(require.resolve('@mond-design-system/tokens/semantic.css'), 'utf8');
const pairs = (
  require('@mond-design-system/tokens/contrast-contract.json') as {
    contrast: { fg: string; bg: string[]; ratio: number }[];
  }
).contrast;

const mdsNames = (css: string) => new Set([...declarations(css).keys()].filter((k) => k.startsWith('--mds-')));
const vars = declarations(brand);

describe('brand-wildcrocus.css', () => {
  it('re-declares every semantic token', () => {
    const own = mdsNames(brand);
    expect([...mdsNames(contract)].filter((t) => !own.has(t))).toEqual([]);
  });

  it('names no --mds-* token the contract lacks', () => {
    const known = mdsNames(contract);
    expect([...mdsNames(brand)].filter((t) => !known.has(t))).toEqual([]);
  });

  it('owns eight brand values; ramps mix from them', () => {
    expect(brand.match(/--wc-brand-[a-z0-9-]+\s*:/g)).toHaveLength(8);
    expect(brand.match(/color-mix\(/g)?.length ?? 0).toBeGreaterThan(10);
  });

  it('has no raw hex outside brand + status values', () => {
    const outside = [...vars].filter(([k, v]) => !/^--wc-(brand|status)-/.test(k) && /#[0-9a-f]{3,8}\b/i.test(v));
    expect(outside).toEqual([]);
  });

  describe.each(pairs)('$fg on its surfaces', ({ fg, bg, ratio }) => {
    it.each(bg)(`clears ${ratio}:1 on %s`, (surface) => {
      const back = resolve(`var(${surface})`, vars);
      const front = resolve(`var(${fg})`, vars, back);
      expect(contrast(front, back)).toBeGreaterThanOrEqual(ratio);
    });
  });
});
