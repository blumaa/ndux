import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test-utils/admin';
import { CalendarConnection } from './CalendarConnection';

const api = vi.hoisted(() => ({
  getCalendarStatus: vi.fn(),
  getBookingZone: vi.fn(async () => 'America/Chicago'),
  startCalendarConnect: vi.fn(async () => 'https://accounts.google.com/o/oauth2/v2/auth?x=1'),
}));
vi.mock('../../api/appointments', () => api);

const assign = vi.fn();
const render = (search = '') =>
  renderAdmin(<CalendarConnection />, { path: `/admin/booking-settings${search}`, routePath: '/admin/booking-settings' });

describe('CalendarConnection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('location', { ...window.location, assign });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('offers to connect when disconnected and sends the browser to Google', async () => {
    api.getCalendarStatus.mockResolvedValue({ status: 'disconnected', lastSyncedAt: null, pending: 0, failing: 0, needsReview: 0 });
    render();
    expect(await screen.findByText('Not connected. Bookings stay here only.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Connect Google Calendar' }));
    expect(api.startCalendarConnect).toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/v2/auth?x=1');
  });

  it('shows sync health when connected', async () => {
    api.getCalendarStatus.mockResolvedValue({
      status: 'connected',
      lastSyncedAt: '2026-12-21T15:00:00.000Z',
      pending: 2,
      failing: 1,
      needsReview: 0,
    });
    render();
    expect(await screen.findByText('Connected to Google Calendar')).toBeInTheDocument();
    expect(screen.getByText(/Last sync: .*December 21, 2026/)).toBeInTheDocument();
    expect(screen.getByText('2 changes waiting to sync')).toBeInTheDocument();
    expect(screen.getByText('1 changes failing to sync')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reconnect' })).toBeInTheDocument();
  });

  it('asks to reconnect when Google revoked access', async () => {
    api.getCalendarStatus.mockResolvedValue({ status: 'reauth_required', lastSyncedAt: null, pending: 0, failing: 0, needsReview: 0 });
    render();
    expect(await screen.findByRole('alert')).toHaveTextContent('Google asked you to sign in again.');
  });

  it('toasts the OAuth result and drops it from the URL', async () => {
    api.getCalendarStatus.mockResolvedValue({ status: 'connected', lastSyncedAt: null, pending: 0, failing: 0, needsReview: 0 });
    const { router } = render('?calendar=error&reason=access_denied');
    expect(await screen.findByText('Calendar connection failed: access_denied')).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });
});
