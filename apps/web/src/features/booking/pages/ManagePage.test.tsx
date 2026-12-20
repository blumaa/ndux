import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fixtureServiceId, renderWithContent } from '@/test-utils/content';
import { bodyOf, NOW, stubBookingFetch } from '../test/stubBookingFetch';
import { ManagePage } from './ManagePage';

const ROW = {
  service_id: fixtureServiceId('whole-being-massage'),
  service_name: { en: 'Whole-Being Massage', es: 'Masaje de Ser Completo' },
  starts_at: '2027-03-05T16:00:00Z',
  ends_at: '2027-03-05T17:00:00Z',
  status: 'confirmed',
  client_name: 'Ana',
  can_cancel: true,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const render = (hash = '#t=tok-123') => renderWithContent(<ManagePage />, { path: `/en/manage${hash}`, routePath: '/:lang/manage' });

describe('ManagePage', () => {
  it('without a token explains where the link comes from', () => {
    stubBookingFetch();
    render('');
    expect(screen.getByText(/private link/)).toBeInTheDocument();
  });

  it('shows the booking for the token', async () => {
    const fetchMock = stubBookingFetch({ 'rpc/get_booking_by_token': () => Response.json([ROW]) });
    render();
    expect(await screen.findByText('Whole-Being Massage')).toBeInTheDocument();
    expect(screen.getByText(/Friday, March 5, 2027/)).toBeInTheDocument();
    expect(bodyOf(fetchMock, 'rpc/get_booking_by_token')).toMatchObject({ p_token: 'tok-123' });
  });

  it.each([
    ['SQL not_found', () => Response.json({ message: 'not_found' }, { status: 400 })],
    ['no row', () => Response.json([])],
  ])('unknown token (%s): not found message', async (_name, reply) => {
    stubBookingFetch({ 'rpc/get_booking_by_token': reply });
    render();
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not find/i);
  });

  it('cancels after confirming', async () => {
    let status = 'confirmed';
    const fetchMock = stubBookingFetch({
      'rpc/get_booking_by_token': () => Response.json([{ ...ROW, status, can_cancel: status === 'confirmed' }]),
      'rpc/cancel_by_token': () => {
        status = 'cancelled';
        return new Response(null, { status: 204 });
      },
    });
    render();
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel appointment' }));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel appointment' }));
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(bodyOf(fetchMock, 'rpc/cancel_by_token')).toMatchObject({ p_token: 'tok-123' });
  });

  it('inside the cutoff: offers the phone number instead', async () => {
    stubBookingFetch({ 'rpc/get_booking_by_token': () => Response.json([{ ...ROW, can_cancel: false }]) });
    render();
    expect(await screen.findByText(/too close/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel appointment' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '612-710-8248' })).toHaveAttribute('href', 'tel:+16127108248');
  });

  it('reschedules to a new slot', async () => {
    const fetchMock = stubBookingFetch({
      'rpc/get_booking_by_token': () => Response.json([ROW]),
      'rpc/reschedule_by_token': () => new Response(null, { status: 204 }),
    });
    render();
    await userEvent.click(await screen.findByRole('button', { name: 'Reschedule' }));
    await userEvent.click(await screen.findByRole('button', { name: '11:00 AM' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move my appointment' }));
    expect(await screen.findByText('Your appointment has been moved.')).toBeInTheDocument();
    expect(bodyOf(fetchMock, 'rpc/reschedule_by_token')).toMatchObject({ p_token: 'tok-123', p_start: '2027-03-02T17:00:00Z' });
  });

  it('reschedule to a taken slot shows why', async () => {
    stubBookingFetch({
      'rpc/get_booking_by_token': () => Response.json([ROW]),
      'rpc/reschedule_by_token': () => Response.json({ message: 'slot_taken' }, { status: 400 }),
    });
    render();
    await userEvent.click(await screen.findByRole('button', { name: 'Reschedule' }));
    await userEvent.click(await screen.findByRole('button', { name: '11:00 AM' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move my appointment' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('just taken');
  });
});
