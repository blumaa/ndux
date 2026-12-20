import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test-utils/admin';
import type { Appointment } from '../lib/types';
import { AppointmentPage } from './AppointmentPage';

const appt: Appointment = {
  id: 'b1',
  serviceId: 's1',
  serviceName: { en: 'Massage' },
  start: '2026-12-21T15:00:00.000Z',
  end: '2026-12-21T16:00:00.000Z',
  status: 'confirmed',
  source: 'web',
  name: 'Ana Ruiz',
  email: 'ana@example.com',
  phone: '612',
  notes: 'Sore neck',
  firstVisit: true,
  needsReview: true,
  clientKey: 'e:ana@example.com',
};

const api = vi.hoisted(() => ({
  getAppointment: vi.fn(),
  getBookingZone: vi.fn(async () => 'America/Chicago'),
  listHistory: vi.fn(),
  setStatus: vi.fn(async () => undefined),
  clearReview: vi.fn(async () => undefined),
  moveAppointment: vi.fn(async () => undefined),
}));
vi.mock('../api/appointments', () => api);

function renderPage() {
  return renderAdmin(<AppointmentPage />, {
    path: '/admin/appointments/b1',
    routePath: '/admin/appointments/:id',
  });
}

describe('AppointmentPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getAppointment.mockResolvedValue(appt);
    api.listHistory.mockResolvedValue([
      appt,
      { ...appt, id: 'b0', start: '2026-11-02T15:00:00.000Z', end: '2026-11-02T16:00:00.000Z', status: 'completed', needsReview: false },
    ]);
  });

  it('shows when, service, status, client and notes in the practice zone', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(screen.getByText(/Monday, December 21, 2026 at 9:00/)).toBeInTheDocument();
    expect(screen.getByText('Massage')).toBeInTheDocument();
    expect(screen.getByText(/Booked · First visit/)).toBeInTheDocument();
    expect(screen.getByText('Client, online')).toBeInTheDocument();
    expect(screen.getByText('Sore neck')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ana@example.com' })).toHaveAttribute('href', 'mailto:ana@example.com');
    expect(screen.getByRole('link', { name: 'Client page' })).toHaveAttribute('href', '/admin/clients/e%3Aana%40example.com');
  });

  it('lists other visits, not this one', async () => {
    renderPage();
    const history = await screen.findByRole('list', { name: 'Visits' });
    const items = within(history).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent(/November 2, 2026/);
    expect(items[0]).toHaveTextContent('Completed');
  });

  it('clears the review flag', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Mark checked' }));
    expect(api.clearReview).toHaveBeenCalledWith('b1');
  });

  it('marks completed', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Mark completed' }));
    expect(api.setStatus).toHaveBeenCalledWith({ id: 'b1', status: 'completed' });
  });

  it('cancels only after confirming', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel appointment' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(api.setStatus).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel appointment' }));
    expect(api.setStatus).toHaveBeenCalledWith({ id: 'b1', status: 'cancelled' });
  });

  it('moves to a new wall-clock start and explains a clash', async () => {
    api.moveAppointment.mockRejectedValueOnce(new Error('slot_taken'));
    renderPage();
    const input = await screen.findByLabelText(/New start/);
    expect(input).toHaveValue('2026-12-21T09:00');
    await userEvent.clear(input);
    await userEvent.type(input, '2026-12-22T11:30');
    await userEvent.click(screen.getByRole('button', { name: 'Move' }));
    expect(api.moveAppointment).toHaveBeenCalledWith({ id: 'b1', start: '2026-12-22T17:30:00.000Z' });
    expect(await screen.findByText('That time overlaps another booking.')).toBeInTheDocument();
  });

  it('offers restore instead of status actions when not booked', async () => {
    api.getAppointment.mockResolvedValue({ ...appt, status: 'cancelled', needsReview: false });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Restore booking' }));
    expect(api.setStatus).toHaveBeenCalledWith({ id: 'b1', status: 'confirmed' });
    expect(screen.queryByRole('button', { name: 'Mark completed' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/New start/)).not.toBeInTheDocument();
  });
});
