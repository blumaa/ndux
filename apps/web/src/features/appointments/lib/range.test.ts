import { describe, expect, it } from 'vitest';
import { parseRange, toRange } from './range';

describe('parseRange', () => {
  it('reads Postgres tstzrange text output as UTC ISO', () => {
    expect(parseRange('["2026-12-21 15:00:00+00","2026-12-21 16:15:00+00")')).toEqual({
      start: '2026-12-21T15:00:00.000Z',
      end: '2026-12-21T16:15:00.000Z',
    });
  });

  it('handles offsets with minutes and fractional seconds', () => {
    expect(parseRange('["2026-12-21 09:00:00.5-06:00","2026-12-21 10:00:00-06")')).toEqual({
      start: '2026-12-21T15:00:00.500Z',
      end: '2026-12-21T16:00:00.000Z',
    });
  });

  it('throws on unbounded or malformed ranges', () => {
    expect(() => parseRange('empty')).toThrow();
    expect(() => parseRange('["2026-12-21 15:00:00+00",)')).toThrow();
  });
});

describe('toRange', () => {
  it('writes a half-open range literal', () => {
    expect(toRange({ start: '2026-12-21T15:00:00.000Z', end: '2026-12-21T16:00:00.000Z' })).toBe(
      '[2026-12-21T15:00:00.000Z,2026-12-21T16:00:00.000Z)',
    );
  });
});
