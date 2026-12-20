type Tree = { [key: string]: string | Tree };

/** Editable site-copy keys: every bundled leaf except admin chrome. `{ a: { b: 'x' } }` → `[['a.b', 'x']]`. */
export function flattenCopy(tree: Tree, prefix = ''): [string, string][] {
  return Object.entries(tree).flatMap(([name, value]) => {
    const key = prefix ? `${prefix}.${name}` : name;
    if (!prefix && name === 'admin') return [];
    return typeof value === 'string' ? [[key, value] as [string, string]] : flattenCopy(value, key);
  });
}
