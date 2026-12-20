import { screen } from '@testing-library/react';
import { renderAdmin } from '@/test-utils/admin';
import { BookingSettingsPage } from './BookingSettingsPage';

vi.mock('@/features/admin', () => ({
  SingletonForm: ({ config }: { config: { id: string } }) => <p>form:{config.id}</p>,
  bookingSettings: { id: 'bookingSettings' },
  hours: { id: 'hours', title: 'admin.resource.hours' },
  overrides: { id: 'overrides', title: 'admin.resource.overrides' },
}));
vi.mock('@/features/appointments', () => ({ CalendarConnection: () => <p>calendar card</p> }));

describe('BookingSettingsPage', () => {
  it('composes the rules form, hours links and the calendar card', () => {
    renderAdmin(<BookingSettingsPage />, { path: '/admin/booking-settings', routePath: '/admin/booking-settings' });
    expect(screen.getByRole('heading', { level: 1, name: 'Booking settings' })).toBeInTheDocument();
    expect(screen.getByText('form:bookingSettings')).toBeInTheDocument();
    expect(screen.getByText('calendar card')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Weekly hours' })).toHaveAttribute('href', '/admin/content/hours');
    expect(screen.getByRole('link', { name: 'Special days' })).toHaveAttribute('href', '/admin/content/overrides');
  });
});
