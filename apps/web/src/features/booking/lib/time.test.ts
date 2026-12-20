import { addDays, dayKey, groupByDay, monthBounds, weekDays, formatTime, formatDayLabel, fromDayKey } from './time';

const TZ = 'America/Chicago';

describe('dayKey', () => {
  it('uses the business zone, not UTC', () => {
    expect(dayKey('2027-03-03T03:00:00Z', TZ)).toBe('2027-03-02'); // 21:00 CST previous day
    expect(dayKey('2027-03-03T16:00:00Z', TZ)).toBe('2027-03-03');
  });
});

describe('addDays', () => {
  it('crosses months and DST without drift', () => {
    expect(addDays('2027-02-27', 3)).toBe('2027-03-02');
    expect(addDays('2027-03-13', 1)).toBe('2027-03-14');
    expect(addDays('2027-03-14', 1)).toBe('2027-03-15');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
});

describe('weekDays', () => {
  it('7 days from week start (Sunday for en, Monday for es)', () => {
    expect(weekDays('2027-03-03', 0)).toEqual(['2027-02-28', '2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05', '2027-03-06']);
    expect(weekDays('2027-03-07', 1)[0]).toBe('2027-03-01');
    expect(weekDays('2027-03-01', 1)[0]).toBe('2027-03-01');
  });
});

describe('monthBounds', () => {
  it('first and last day', () => {
    expect(monthBounds('2027-02-14')).toEqual({ from: '2027-02-01', to: '2027-02-28' });
    expect(monthBounds('2028-02-03')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(monthBounds('2027-12-31')).toEqual({ from: '2027-12-01', to: '2027-12-31' });
  });
});

describe('groupByDay', () => {
  it('groups slots under their local day, order kept', () => {
    const slots = [
      { start: '2027-03-02T18:00:00Z', end: '2027-03-02T19:00:00Z' },
      { start: '2027-03-03T03:00:00Z', end: '2027-03-03T04:00:00Z' },
      { start: '2027-03-03T16:00:00Z', end: '2027-03-03T17:00:00Z' },
    ];
    const g = groupByDay(slots, TZ);
    expect(g.get('2027-03-02')).toHaveLength(2);
    expect(g.get('2027-03-03')).toEqual([slots[2]]);
  });
});

describe('format', () => {
  it('time in business zone per language', () => {
    expect(formatTime('2027-03-03T16:00:00Z', 'en', TZ)).toMatch(/^10:00\sAM$/);
    expect(formatTime('2027-03-03T16:00:00Z', 'es', TZ)).toMatch(/10:00/);
  });
  it('day label independent of viewer zone', () => {
    expect(formatDayLabel('2027-03-03', 'en')).toBe('Wednesday, March 3');
    expect(formatDayLabel('2027-03-03', 'es')).toBe('miércoles, 3 de marzo');
  });
});

describe('fromDayKey', () => {
  it('midnight of that day in the zone', () => {
    const d = fromDayKey('2027-03-14', TZ);
    expect(dayKey(d.toISOString(), TZ)).toBe('2027-03-14');
    expect(d.getTime()).toBe(Date.parse('2027-03-14T06:00:00Z'));
  });
});
