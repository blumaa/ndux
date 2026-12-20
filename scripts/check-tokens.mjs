// Token discipline for component CSS (everything outside src/tokens/).
// 1. No raw colors: palette lives in tokens/brand-wildcrocus.css only.
// 2. No raw lengths except 0 and 1px hairlines: spacing/radius/sizes come from --mds-* or --wc-*.
// 3. Every var(--mds-*|--wc-*) used is declared somewhere: an undefined custom property drops the declaration silently.
//    brand-template.css excluded: it is a copy for brands to fill, not the contract.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { APP, read, rel, report, scan } from './lib/gate.mjs';

const TOKENS_DIR = join(APP, 'tokens');
const FIXTURE = process.argv.includes('--root');
// Real repo must resolve MDS tokens, else every --mds-* reads as undeclared. Fixture trees declare their own in tokens/.
const mdsDir = FIXTURE
  ? null
  : dirname(createRequire(join(APP, '..', 'package.json')).resolve('@mond-design-system/tokens/styles.css'));

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
const declared = new Set();
// Breakpoint values: @media cannot read custom properties, so a query may spell a --mds-bp-* value literally.
const breakpoints = new Set();
for (const file of [...scan(TOKENS_DIR, ['.css']), ...(mdsDir ? scan(mdsDir, ['.css']).filter((f) => !f.endsWith('brand-template.css')) : [])]) {
  const css = stripComments(read(file));
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:/g)) declared.add(m[1]);
  for (const m of css.matchAll(/--mds-bp-[a-z0-9]+\s*:\s*([\d.]+(?:px|rem|em))/g)) breakpoints.add(m[1]);
}
const LENGTH = /(?<![\w-])(?:\d*\.)?\d+(?:px|rem|em|vw|vh)\b/g;
const onBreakpointScale = (line) => /^\s*@(media|container)\b/.test(line) && (line.match(LENGTH) ?? []).every((v) => breakpoints.has(v));

const RULES = [
  [/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/i, 'raw color: use a --mds-* role or --wc-* token'],
  [/(?<![\w-])(?!1px\b)(?:\d*\.)?\d+(?:px|rem|em|vw|vh)\b/, 'raw length: use --mds-space-*, --mds-radius-* or a --wc-* length'],
];

const files = scan(APP, ['.css']).filter((f) => !f.startsWith(TOKENS_DIR));
const violations = [];
for (const file of files) {
  stripComments(read(file))
    .split('\n')
    .forEach((line, i) => {
      for (const [re, detail] of RULES) if (re.test(line) && !(detail.startsWith('raw length') && onBreakpointScale(line))) violations.push({ file: rel(file), line: i + 1, detail });
      for (const m of line.matchAll(/var\((--(?:mds|wc)-[a-z0-9-]+)/g)) {
        if (!declared.has(m[1])) violations.push({ file: rel(file), line: i + 1, detail: `${m[1]} is not declared` });
      }
    });
}

report({ name: 'token discipline', violations, scanned: files.length, ok: 'component CSS uses tokens only', fix: 'add the value to tokens/ once, reference it by name.' });
