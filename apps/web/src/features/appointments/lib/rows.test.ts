import { describe, expect, it } from 'vitest';
import { toAppointment, toBlock, toBusy, toClient } from './rows';

const bookingRow = {
  id: 'b1',
  service_id: 's1',
  during: '["2026-12-21 15:00:00+00","2026-12-21 16:00:00+00")',
  status: 'confirmed',
  source: 'web',
  client_name: 'Ana',
  client_email: 'ana@example.com',
  client_phone: '612',
  notes: 'neck',
  first_visit: true,
  needs_review: false,
  client_key: 'e:ana@example.com',
  services: { name: { en: 'Massage', es: 'Masaje' } },
};

describe('row mappers', () => {
  it('maps a booking row', () => {
    expect(toAppointment(bookingRow)).toEqual({
      id: 'b1',
      serviceId: 's1',
      serviceName: { en: 'Massage', es: 'Masaje' },
      start: '2026-12-21T15:00:00.000Z',
      end: '2026-12-21T16:00:00.000Z',
      status: 'confirmed',
      source: 'web',
      name: 'Ana',
      email: 'ana@example.com',
      phone: '612',
      notes: 'neck',
      firstVisit: true,
      needsReview: false,
      clientKey: 'e:ana@example.com',
    });
  });

  it('tolerates a missing service join', () => {
    expect(toAppointment({ ...bookingRow, services: null }).serviceName).toBeNull();
  });

  it('maps busy and block rows', () => {
    const during = '["2026-12-21 15:00:00+00","2026-12-21 16:00:00+00")';
    expect(toBusy({ id: 'x', during })).toEqual({ id: 'x', start: '2026-12-21T15:00:00.000Z', end: '2026-12-21T16:00:00.000Z' });
    expect(toBlock({ id: 't', during, note: 'lunch' }).note).toBe('lunch');
  });

  it('maps an admin_clients row', () => {
    expect(
      toClient({
        client_key: 'p:612',
        name: 'Bo',
        email: '',
        phone: '612',
        bookings: 3,
        visits: 2,
        no_shows: 1,
        last_visit: '2026-12-01T15:00:00+00:00',
        next_visit: null,
        note: null,
      }),
    ).toEqual({
      key: 'p:612',
      name: 'Bo',
      email: '',
      phone: '612',
      bookings: 3,
      visits: 2,
      noShows: 1,
      lastVisit: '2026-12-01T15:00:00+00:00',
      nextVisit: null,
      note: '',
    });
  });
});
