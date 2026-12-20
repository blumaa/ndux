import { buildIcs } from './ics';

describe('buildIcs', () => {
  const ics = buildIcs({
    uid: 'abc@wildcrocus',
    start: '2027-03-03T16:00:00Z',
    end: '2027-03-03T17:00:00.000Z',
    summary: 'Massage; Wild Crocus, 60 min',
    location: '314 Clifton Ave, Suite 303\nMinneapolis',
    now: new Date('2027-03-01T12:00:00Z'),
  });
  const lines = ics.split('\r\n');

  it('is a CRLF VCALENDAR with one event', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines).toContain('VERSION:2.0');
    expect(lines).toContain('BEGIN:VEVENT');
    expect(lines.at(-2)).toBe('END:VCALENDAR');
    expect(lines.at(-1)).toBe('');
  });
  it('UTC stamps', () => {
    expect(lines).toContain('DTSTART:20270303T160000Z');
    expect(lines).toContain('DTEND:20270303T170000Z');
    expect(lines).toContain('DTSTAMP:20270301T120000Z');
    expect(lines).toContain('UID:abc@wildcrocus');
  });
  it('escapes text per RFC 5545', () => {
    expect(lines).toContain('SUMMARY:Massage\\; Wild Crocus\\, 60 min');
    expect(lines).toContain('LOCATION:314 Clifton Ave\\, Suite 303\\nMinneapolis');
  });
});
