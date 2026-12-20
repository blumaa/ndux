import { describe, expect, it } from 'vitest';
import en from '@/locales/en.json';
import es from '@/locales/es.json';

type Tree = { [key: string]: string | Tree };

function keys(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === 'string' ? [`${prefix}${k}`] : keys(v, `${prefix}${k}.`),
  );
}

function leaves(tree: Tree): string[] {
  return Object.values(tree).flatMap((v) => (typeof v === 'string' ? [v] : leaves(v)));
}

describe('locale files', () => {
  it('es has exactly the keys en has', () => {
    expect(keys(es).sort()).toEqual(keys(en).sort());
  });

  it('has no empty strings', () => {
    expect([...leaves(en), ...leaves(es)].filter((s) => s.trim() === '')).toEqual([]);
  });
});
