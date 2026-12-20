import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test-utils/admin';
import type { Client } from '../lib/types';
import { ClientsPage } from './ClientsPage';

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
  note: '',
};
const bo: Client = { ...ana, key: 'p:651', name: 'Bo Lee', email: '', phone: '651', lastVisit: null };

const api = vi.hoisted(() => ({
  listClients: vi.fn(),
  getBookingZone: vi.fn(async () => 'America/Chicago'),
}));
vi.mock('../api/appointments', () => api);

const renderPage = () => renderAdmin(<ClientsPage />, { path: '/admin/clients', routePath: '/admin/clients' });

describe('ClientsPage', () => {
  beforeEach(() => api.listClients.mockResolvedValue([ana, bo]));

  it('lists clients with counts, visit dates and a link to each', async () => {
    renderPage();
    const link = await screen.findByRole('link', { name: 'Ana Ruiz' });
    expect(link).toHaveAttribute('href', '/admin/clients/e%3Aana%40example.com');
    const row = link.closest('li') as HTMLElement;
    expect(within(row).getByText('November 2, 2026')).toBeInTheDocument();
    expect(within(row).getByText('None')).toBeInTheDocument();
    expect(within(row).getByText('2')).toBeInTheDocument();
  });

  it('filters by name, email or phone', async () => {
    renderPage();
    await userEvent.type(await screen.findByLabelText('Search clients'), '651');
    expect(screen.queryByRole('link', { name: 'Ana Ruiz' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bo Lee' })).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Search clients'));
    await userEvent.type(screen.getByLabelText('Search clients'), 'zzz');
    expect(screen.getByText('No client matches.')).toBeInTheDocument();
  });

  it('says so when nobody booked yet', async () => {
    api.listClients.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('No clients yet.')).toBeInTheDocument();
  });
});
