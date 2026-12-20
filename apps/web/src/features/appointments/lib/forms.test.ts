import { validateAppointment, validateBlock } from './forms';

const Z = 'America/Chicago';

describe('validateAppointment', () => {
  it('converts wall time to an instant and trims', () => {
    const r = validateAppointment({ serviceId: 's1', start: '2026-12-21T09:00', name: ' Ana ', email: '', phone: '', notes: '' }, Z);
    expect(r).toEqual({ ok: true, data: { serviceId: 's1', start: '2026-12-21T15:00:00.000Z', name: 'Ana', email: '', phone: '', notes: '' } });
  });

  it('flags missing service, start and name', () => {
    const r = validateAppointment({ serviceId: '', start: '', name: ' ', email: '', phone: '', notes: '' }, Z);
    expect(r).toEqual({
      ok: false,
      errors: { serviceId: 'admin.appt.pickService', start: 'admin.error.required', name: 'admin.error.required' },
    });
  });
});

describe('validateBlock', () => {
  it('accepts end after start', () => {
    expect(validateBlock({ start: '2026-12-21T09:00', end: '2026-12-21T10:00', note: ' Lunch ' }, Z)).toEqual({
      ok: true,
      data: { start: '2026-12-21T15:00:00.000Z', end: '2026-12-21T16:00:00.000Z', note: 'Lunch' },
    });
  });

  it('refuses end at or before start', () => {
    expect(validateBlock({ start: '2026-12-21T09:00', end: '2026-12-21T09:00', note: '' }, Z)).toEqual({
      ok: false,
      errors: { end: 'admin.appt.endBeforeStart' },
    });
  });
});
