import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test-utils/admin';
import type { Appointment, Client } from '../lib/types';
import { ClientPage } from './ClientPage';

const ana: Client = {
  key: 'e:ana@example.com',
  name: 'Ana Ruiz',
  email: 'ana@example.com',
  phone: '612',
  bookings: 3,
  visits: 2,
  noShows: 1,
  lastVisit: '2026-11-02T15:00:00.000Z',
  nextVisit: null,
  note: 'Likes firm pressure',
};
const visit: Appointment = {
  id: 'b0',
  serviceId: 's1',
  serviceName: { en: 'Massage' },
  start: '2026-11-02T15:00:00.000Z',
  end: '2026-11-02T16:00:00.000Z',
  status: 'completed',
  source: 'web',
  name: 'Ana Ruiz',
  email: 'ana@example.com',
  phone: '612',
  notes: '',
  firstVisit: false,
  needsReview: false,
  clientKey: ana.key,
};

const api = vi.hoisted(() => ({
  listClients: vi.fn(),
  listHistory: vi.fn(),
  saveClientNote: vi.fn(async () => undefined),
  getBookingZone: vi.fn(async () => 'America/Chicago'),
}));
vi.mock('../api/appointments', () => api);

const renderPage = (key = ana.key) =>
  renderAdmin(<ClientPage />, { path: `/admin/clients/${encodeURIComponent(key)}`, routePath: '/admin/clients/:key' });

describe('ClientPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listClients.mockResolvedValue([ana]);
    api.listHistory.mockResolvedValue([visit]);
  });

  it('shows contact, visits and the private note', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ana@example.com' })).toHaveAttribute('href', 'mailto:ana@example.com');
    expect(screen.getByLabelText(/Private notes/)).toHaveValue('Likes firm pressure');
    expect(await screen.findByRole('link', { name: /November 2, 2026/ })).toHaveAttribute('href', '/admin/appointments/b0');
    expect(api.listHistory).toHaveBeenCalledWith(ana.key);
  });

  it('saves the note', async () => {
    renderPage();
    const note = await screen.findByLabelText(/Private notes/);
    await userEvent.clear(note);
    await userEvent.type(note, 'Allergic to lavender');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(api.saveClientNote).toHaveBeenCalledWith({ key: ana.key, note: 'Allergic to lavender' });
    expect(await screen.findByText('Notes saved')).toBeInTheDocument();
  });

  it('reports an unknown client', async () => {
    renderPage('e:nobody');
    expect(await screen.findByRole('alert')).toHaveTextContent('No client found.');
  });
});
