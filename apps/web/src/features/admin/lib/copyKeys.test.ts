import { describe, expect, it } from 'vitest';
import { flattenCopy } from './copyKeys';

describe('flattenCopy', () => {
  it('flattens nested leaves to dotted keys', () => {
    expect(flattenCopy({ nav: { home: 'Home', sub: { a: 'A' } }, title: 'T' })).toEqual([
      ['nav.home', 'Home'],
      ['nav.sub.a', 'A'],
      ['title', 'T'],
    ]);
  });

  it('skips the top-level admin tree only', () => {
    expect(flattenCopy({ admin: { x: 'X' }, page: { admin: 'Y' } })).toEqual([['page.admin', 'Y']]);
  });
});
