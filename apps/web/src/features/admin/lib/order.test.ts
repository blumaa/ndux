import { moveKey } from './order';

describe('moveKey', () => {
  it('swaps with neighbour', () => {
    expect(moveKey(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveKey(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
  });
  it('edges return null: nothing to write', () => {
    expect(moveKey(['a', 'b'], 0, -1)).toBeNull();
    expect(moveKey(['a', 'b'], 1, 1)).toBeNull();
  });
});
