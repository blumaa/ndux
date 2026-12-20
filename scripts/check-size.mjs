// Component over 300 lines is usually two components. Tests excluded.
import { APP, read, rel, report, scan } from './lib/gate.mjs';

const MAX = 300;
const files = scan(APP, ['.tsx']).filter((f) => !/\.test\.tsx$/.test(f));
const violations = files
  .map((file) => ({ file: rel(file), lines: read(file).split('\n').length }))
  .filter((f) => f.lines > MAX)
  .map((f) => ({ file: f.file, detail: `${f.lines} lines (max ${MAX})` }));

report({ name: `component over ${MAX} lines`, violations, scanned: files.length, ok: `no component over ${MAX} lines`, fix: 'split it: a screen doing two things is two components.' });
