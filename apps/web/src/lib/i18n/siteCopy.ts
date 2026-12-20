import type { i18n as I18n } from 'i18next';
import type { Lang } from './lang';

type Tree = { [key: string]: string | Tree };
export interface CopyRow {
  key: string;
  lang: Lang;
  value: string;
}

/** `a.b` rows → `{ a: { b } }`, the shape i18next bundles use. */
export function nestKeys(rows: readonly Pick<CopyRow, 'key' | 'value'>[]): Tree {
  const root: Tree = {};
  for (const { key, value } of rows) {
    const parts = key.split('.');
    const leaf = parts.pop()!;
    let node = root;
    for (const part of parts) node = (node[part] = typeof node[part] === 'object' ? node[part] : {}) as Tree;
    node[leaf] = value;
  }
  return root;
}

/** Admin-edited short copy (site_copy) overrides bundled locale strings. Deep merge, overwrite. Blank = keep bundled. */
export function applySiteCopy(i18n: I18n, rows: readonly CopyRow[]): void {
  for (const lang of ['en', 'es'] as const) {
    const mine = rows.filter((row) => row.lang === lang && row.value.trim() !== '');
    if (mine.length) i18n.addResourceBundle(lang, 'translation', nestKeys(mine), true, true);
  }
}
