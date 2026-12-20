// Writes are deterministic: UI moves once, on the server's answer. onMutate = optimistic update = banned.
// Need an exemption? Name it here with a reason, so review sees it.
import { APP, read, rel, report, scan } from './lib/gate.mjs';

const files = scan(APP, ['.ts', '.tsx']).filter((f) => !/\.test\.tsx?$/.test(f));
const violations = files.flatMap((file) =>
  read(file)
    .split('\n')
    .flatMap((line, i) => (/\bonMutate\b/.test(line) ? [{ file: rel(file), line: i + 1, detail: 'onMutate: optimistic update' }] : [])),
);

report({ name: 'optimistic update found', violations, scanned: files.length, ok: 'no optimistic updates', fix: 'show busy for the round trip, render the server response.' });
