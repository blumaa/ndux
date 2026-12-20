import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test-utils/admin';
import type { Feed } from '../lib/types';
import { AppointmentsPage } from './AppointmentsPage';

const api = vi.hoisted(() => ({
  listFeed: vi.fn(),
  getBookingZone: vi.fn(async () => 'America/Chicago'),
  getCalendarStatus: vi.fn(),
  moveAppointment: vi.fn(),
  removeBlock: vi.fn(async () => undefined),
}));
vi.mock('../api/appointments', () => api);

// FullCalendar needs layout APIs jsdom lacks. Stand-in exposes the same callbacks.
vi.mock('../components/AppointmentsCalendar/AppointmentsCalendar', async () => {
  const { useEffect } = await import('react');
  return {
    EVENT_CLASSES: { confirmed: 'c', completed: 'd', no_show: 'n', cancelled: 'x', review: 'r', block: 'b', busy: 'y' },
    AppointmentsCalendar: (p: {
      events: { id: string; title: string; extendedProps?: { kind: string; id: string } }[];
      timeZone: string;
      onRange: (s: { start: string; end: string }) => void;
      onSelect: (s: { start: string; end: string }) => void;
      onOpen: (kind: string, id: string) => void;
      onMove: (id: string, start: string) => Promise<unknown>;
    }) => {
      const { onRange } = p;
      useEffect(() => onRange({ start: '2026-12-20T06:00:00.000Z', end: '2026-12-27T06:00:00.000Z' }), [onRange]);
      return (
        <div data-testid="calendar" data-zone={p.timeZone}>
          {p.events.map((e) => (
            <button key={e.id} type="button" onClick={() => e.extendedProps && p.onOpen(e.extendedProps.kind, e.extendedProps.id)}>
              {e.title}
            </button>
          ))}
          <button type="button" onClick={() => p.onSelect({ start: '2026-12-21T15:00:00.000Z', end: '2026-12-21T16:00:00.000Z' })}>
            select-slot
          </button>
          <button type="button" onClick={() => void p.onMove('b1', '2026-12-22T15:00:00.000Z').catch(() => undefined)}>
            drag-b1
          </button>
        </div>
      );
    },
  };
});

const span = { start: '2026-12-21T15:00:00.000Z', end: '2026-12-21T16:00:00.000Z' };
const feed: Feed = {
  appointments: [
    {
      id: 'b1',
      serviceId: 's1',
      serviceName: { en: 'Massage' },
      ...span,
      status: 'confirmed',
      source: 'web',
      name: 'Ana',
      email: '',
      phone: '',
      notes: '',
      firstVisit: false,
      needsReview: true,
      clientKey: 'n:ana',
    },
  ],
  busy: [],
  blocks: [{ id: 't1', note: 'Lunch', ...span }],
};

function renderPage() {
  return renderAdmin(<AppointmentsPage />, {
    path: '/admin/appointments',
    routePath: '/admin/appointments',
    extra: [
      { path: '/admin/appointments/new', element: <p>new page</p> },
      { path: '/admin/appointments/:id', element: <p>detail page</p> },
    ],
  });
}

describe('AppointmentsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listFeed.mockResolvedValue(feed);
    api.getCalendarStatus.mockResolvedValue({ status: 'connected', lastSyncedAt: null, pending: 0, failing: 0, needsReview: 1 });
  });

  it('loads the visible range in the practice zone and shows bookings and blocks', async () => {
    renderPage();
    expect(await screen.findByRole('button', { name: 'Ana · Massage' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Blocked · Lunch' })).toBeInTheDocument();
    expect(screen.getByTestId('calendar')).toHaveAttribute('data-zone', 'America/Chicago');
    expect(api.listFeed).toHaveBeenCalledWith({ start: '2026-12-20T06:00:00.000Z', end: '2026-12-27T06:00:00.000Z' });
    expect(screen.getByText('1 appointments need a check.')).toBeInTheDocument();
  });

  it('warns when Google needs a reconnect', async () => {
    api.getCalendarStatus.mockResolvedValue({ status: 'reauth_required', lastSyncedAt: null, pending: 0, failing: 0, needsReview: 0 });
    renderPage();
    expect(await screen.findByRole('link', { name: /Reconnect/ })).toHaveAttribute('href', '/admin/booking-settings');
  });

  it('opens a booking on click', async () => {
    const { router } = renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Ana · Massage' }));
    expect(router.state.location.pathname).toBe('/admin/appointments/b1');
  });

  it('turns a selection into a prefilled new form', async () => {
    const { router } = renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'select-slot' }));
    expect(router.state.location.pathname).toBe('/admin/appointments/new');
    expect(new URLSearchParams(router.state.location.search).get('start')).toBe(span.start);
    expect(new URLSearchParams(router.state.location.search).get('end')).toBe(span.end);
  });

  it('moves on drag and explains a clash', async () => {
    api.moveAppointment.mockRejectedValue(new Error('slot_taken'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'drag-b1' }));
    expect(api.moveAppointment).toHaveBeenCalledWith({ id: 'b1', start: '2026-12-22T15:00:00.000Z' });
    expect(await screen.findByText('That time overlaps another booking.')).toBeInTheDocument();
  });

  it('removes a block only after confirming', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Blocked · Lunch' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(api.removeBlock).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove block' }));
    expect(api.removeBlock).toHaveBeenCalledWith('t1');
  });
});
