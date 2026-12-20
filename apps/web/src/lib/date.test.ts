import { formatDate, formatWhen, fromWallInput, toWallInput } from './date';

it('formats in the business time zone, per language', () => {
  // 03:00 UTC on Mar 2 is still Mar 1 in Minneapolis
  expect(formatDate('2026-03-02T03:00:00Z', 'en')).toBe('March 1, 2026');
  expect(formatDate('2026-03-02T03:00:00Z', 'es')).toBe('1 de marzo de 2026');
});

it('formatWhen: full date + time in the zone', () => {
  expect(formatWhen('2027-03-02T16:00:00Z', 'en', 'America/Chicago')).toBe('Tuesday, March 2, 2027 at 10:00 AM');
});

describe('wall clock inputs (datetime-local) in a named zone', () => {
  it('instant to wall string', () => {
    expect(toWallInput('2027-03-02T16:00:00Z', 'America/Chicago')).toBe('2027-03-02T10:00');
    // after DST starts (Mar 14 2027): CDT = UTC-5
    expect(toWallInput('2027-03-16T15:00:00Z', 'America/Chicago')).toBe('2027-03-16T10:00');
  });

  it('wall string to instant, DST aware', () => {
    expect(fromWallInput('2027-03-02T10:00', 'America/Chicago')).toBe('2027-03-02T16:00:00.000Z');
    expect(fromWallInput('2027-03-16T10:00', 'America/Chicago')).toBe('2027-03-16T15:00:00.000Z');
  });

  it('blank or malformed = null', () => {
    expect(fromWallInput('', 'America/Chicago')).toBeNull();
    expect(fromWallInput('2027-03-02', 'America/Chicago')).toBeNull();
  });
});
