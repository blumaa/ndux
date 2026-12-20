/** New key order after moving index by -1/+1. Null at the edges. */
export function moveKey(keys: readonly string[], index: number, dir: -1 | 1): string[] | null {
  const target = index + dir;
  if (target < 0 || target >= keys.length) return null;
  const next = [...keys];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}
