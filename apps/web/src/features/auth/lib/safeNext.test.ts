import { describe, expect, it } from 'vitest';
import { safeNext } from './safeNext';

describe('safeNext', () => {
  it('keeps admin paths', () => {
    expect(safeNext('/admin/media?x=1')).toBe('/admin/media?x=1');
  });

  it.each([null, '', '//evil.com/admin', 'https://evil.com', '/en/about'])('falls back to /admin for %s', (next) => {
    expect(safeNext(next)).toBe('/admin');
  });
});
