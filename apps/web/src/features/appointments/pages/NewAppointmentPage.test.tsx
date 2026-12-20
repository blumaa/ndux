import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test-utils/admin';
import { NewAppointmentPage } from './NewAppointmentPage';

const api = vi.hoisted(() => ({
  listBookableServices: vi.fn(async () => [
    { id: 's1', name: { en: 'Massage', es: 'Masaje' }, durationMinutes: 60 },
    { id: 's2', name: { en: 'Reiki' }, durationMinutes: 90 },
  ]),
  getBookingZone: vi.fn(async () => 'America/Chicago'),
  createAppointment: vi.fn(async () => 'b9'),
  addBlock: vi.fn(async () => undefined),
}));
vi.mock('../api/appointments', () => api);

// 15:00Z / 16:00Z = 09:00 / 10:00 in Chicago (CST).
const START = '2026-12-21T15:00:00.000Z';
const END = '2026-12-21T16:00:00.000Z';

function renderPage(search = `?start=${START}&end=${END}`) {
  return renderAdmin(<NewAppointmentPage />, {
    path: `/admin/appointments/new${search}`,
    routePath: '/admin/appointments/new',
    extra: [
      { path: '/admin/appointments/:id', element: <p>detail page</p> },
      { path: '/admin/appointments', element: <p>calendar page</p> },
    ],
  });
}

describe('NewAppointmentPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('prefills the selection as wall time in the practice zone and books', async () => {
    const { router } = renderPage();
    const start = await screen.findByLabelText(/Start/);
    expect(start).toHaveValue('2026-12-21T09:00');
    await userEvent.selectOptions(screen.getByLabelText(/Service/), 's2');
    await userEvent.type(screen.getByLabelText(/Client name/), 'Ana');
    await userEvent.type(screen.getByLabelText(/Phone/), '612');
    await userEvent.click(screen.getByRole('button', { name: 'Book appointment' }));
    expect(api.createAppointment).toHaveBeenCalledWith({
      serviceId: 's2',
      start: START,
      name: 'Ana',
      email: '',
      phone: '612',
      notes: '',
    });
    await screen.findByText('detail page');
    expect(router.state.location.pathname).toBe('/admin/appointments/b9');
  });

  it('requires service and name', async () => {
    renderPage('');
    await userEvent.click(await screen.findByRole('button', { name: 'Book appointment' }));
    expect(screen.getByLabelText(/Service/)).toHaveAccessibleDescription(/Choose a service/);
    expect(screen.getAllByText('Required').length).toBeGreaterThan(0);
    expect(api.createAppointment).not.toHaveBeenCalled();
  });

  it('explains a clash from the server', async () => {
    api.createAppointment.mockRejectedValueOnce(new Error('slot_taken'));
    renderPage();
    await userEvent.selectOptions(await screen.findByLabelText(/Service/), 's1');
    await userEvent.type(screen.getByLabelText(/Client name/), 'Ana');
    await userEvent.click(screen.getByRole('button', { name: 'Book appointment' }));
    expect(await screen.findByText('That time overlaps another booking.')).toBeInTheDocument();
  });

  it('blocks time with start, end and note', async () => {
    const { router } = renderPage();
    await userEvent.click(await screen.findByRole('radio', { name: 'Block time' }));
    expect(screen.getByLabelText(/End/)).toHaveValue('2026-12-21T10:00');
    await userEvent.type(screen.getByLabelText(/Reason/), 'Lunch');
    await userEvent.click(screen.getByRole('button', { name: 'Block this time' }));
    expect(api.addBlock).toHaveBeenCalledWith({ start: START, end: END, note: 'Lunch' });
    await screen.findByText('calendar page');
    expect(router.state.location.pathname).toBe('/admin/appointments');
  });

  it('refuses an end before the start', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('radio', { name: 'Block time' }));
    const end = screen.getByLabelText(/End/);
    await userEvent.clear(end);
    await userEvent.type(end, '2026-12-21T08:00');
    await userEvent.click(screen.getByRole('button', { name: 'Block this time' }));
    expect(screen.getByText('End must be after start')).toBeInTheDocument();
    expect(api.addBlock).not.toHaveBeenCalled();
  });
});
