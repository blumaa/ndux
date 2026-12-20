import { describe, expect, it } from 'vitest';
import { toEvents, type EventClasses } from './events';
import type { Appointment } from './types';

const classes: EventClasses = {
  confirmed: 'c-confirmed',
  completed: 'c-completed',
  no_show: 'c-no-show',
  cancelled: 'c-cancelled',
  review: 'c-review',
  block: 'c-block',
  busy: 'c-busy',
};

const appt = (over: Partial<Appointment> = {}): Appointment => ({
  id: 'b1',
  serviceId: 's1',
  serviceName: { en: 'Massage', es: 'Masaje' },
  start: '2026-12-21T15:00:00.000Z',
  end: '2026-12-21T16:00:00.000Z',
  status: 'confirmed',
  source: 'web',
  name: 'Ana',
  email: '',
  phone: '',
  notes: '',
  firstVisit: false,
  needsReview: false,
  clientKey: 'n:ana',
  ...over,
});

const labels = { busy: 'Busy', timeOff: 'Blocked' };

describe('toEvents', () => {
  it('makes confirmed bookings draggable, titled with client and service', () => {
    const [e] = toEvents({ appointments: [appt()], busy: [], blocks: [] }, { lang: 'es', labels, classes });
    expect(e).toMatchObject({
      id: 'b:b1',
      title: 'Ana · Masaje',
      start: '2026-12-21T15:00:00.000Z',
      end: '2026-12-21T16:00:00.000Z',
      editable: true,
      classNames: ['c-confirmed'],
      extendedProps: { kind: 'booking', id: 'b1' },
    });
  });

  it('locks past states and flags review', () => {
    const events = toEvents(
      { appointments: [appt({ id: 'a', status: 'completed' }), appt({ id: 'b', needsReview: true })], busy: [], blocks: [] },
      { lang: 'en', labels, classes },
    );
    expect(events[0]).toMatchObject({ editable: false, classNames: ['c-completed'] });
    expect(events[1]).toMatchObject({ editable: true, classNames: ['c-confirmed', 'c-review'] });
  });

  it('hides cancelled bookings', () => {
    expect(toEvents({ appointments: [appt({ status: 'cancelled' })], busy: [], blocks: [] }, { lang: 'en', labels, classes })).toEqual([]);
  });

  it('renders busy as background and blocks as clickable, fixed events', () => {
    const span = { start: '2026-12-21T18:00:00.000Z', end: '2026-12-21T19:00:00.000Z' };
    const [busy, block] = toEvents(
      { appointments: [], busy: [{ id: 'x', ...span }], blocks: [{ id: 't', note: 'Lunch', ...span }] },
      { lang: 'en', labels, classes },
    );
    expect(busy).toMatchObject({ id: 'x:x', display: 'background', title: 'Busy', classNames: ['c-busy'] });
    expect(block).toMatchObject({
      id: 't:t',
      title: 'Blocked · Lunch',
      editable: false,
      classNames: ['c-block'],
      extendedProps: { kind: 'block', id: 't' },
    });
  });
});
