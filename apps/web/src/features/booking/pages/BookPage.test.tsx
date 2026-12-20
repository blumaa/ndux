import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fixtureServiceId, renderWithContent } from '@/test-utils/content';
import { bodyOf, NOW, stubBookingFetch } from '../test/stubBookingFetch';
import { BookPage } from './BookPage';

const MASSAGE = fixtureServiceId('whole-being-massage');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const render = (path = '/en/book') => renderWithContent(<BookPage />, { path, routePath: '/:lang/book' });

async function pickTenAm() {
  await userEvent.click(await screen.findByRole('button', { name: '10:00 AM' }));
  await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
}

async function fillDetails() {
  await userEvent.type(screen.getByLabelText(/^Name/), 'Ana');
  await userEvent.type(screen.getByLabelText(/^Email/), 'ana@example.com');
  await userEvent.click(screen.getByLabelText(/agree to the cancellation policy/));
}

describe('BookPage', () => {
  it('lists only bookable services, then shows times for the chosen one', async () => {
    stubBookingFetch();
    render();
    expect(await screen.findByRole('heading', { name: 'Choose a service' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Whole-Being Massage$/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reiki/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Whole-Being Massage$/ }));
    expect(await screen.findByRole('heading', { name: 'Pick a date and time' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: '11:00 AM' })).toBeInTheDocument();
    expect(screen.getByText(/Minneapolis time/)).toBeInTheDocument();
  });

  it('books with ?service preset and shows the manage link once', async () => {
    const fetchMock = stubBookingFetch();
    render('/en/book?service=whole-being-massage');
    await pickTenAm();
    await fillDetails();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByRole('status')).toHaveTextContent('confirmed');
    expect(screen.getByRole('link', { name: /\/en\/manage#t=tok-123$/ })).toBeInTheDocument();
    expect(bodyOf(fetchMock, 'functions/v1/book')).toMatchObject({
      service_id: MASSAGE,
      start: '2027-03-02T16:00:00Z',
      name: 'Ana',
      email: 'ana@example.com',
      first_visit: false,
      website: '',
    });
  });

  it('requires policy agreement before sending', async () => {
    const fetchMock = stubBookingFetch();
    render('/en/book?service=whole-being-massage');
    await pickTenAm();
    await userEvent.type(screen.getByLabelText(/^Name/), 'Ana');
    await userEvent.type(screen.getByLabelText(/^Email/), 'ana@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByText('Please agree to the policy to book')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('functions/v1/book'))).toBe(false);
  });

  it('slot taken: back to times with an alert, details kept', async () => {
    stubBookingFetch({ 'functions/v1/book': () => Response.json({ error: 'slot_taken' }, { status: 409 }) });
    render('/en/book?service=whole-being-massage');
    await pickTenAm();
    await fillDetails();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('just taken');
    expect(screen.getByRole('heading', { name: 'Pick a date and time' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await pickTenAm();
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Ana');
  });

  it('shows other book errors on the details step', async () => {
    stubBookingFetch({ 'functions/v1/book': () => Response.json({ error: 'rate_limited' }, { status: 429 }) });
    render('/en/book?service=whole-being-massage');
    await pickTenAm();
    await fillDetails();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts');
  });

  it('week view lists days with open counts', async () => {
    stubBookingFetch();
    render('/en/book?service=whole-being-massage');
    await userEvent.click(await screen.findByRole('radio', { name: 'Week' }));
    const tue = await screen.findByRole('button', { name: /Tuesday, March 2: 2 open/ });
    expect(tue).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Sunday, February 28: 0 open/ })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /Wednesday, March 3/ }));
    expect(within(screen.getByRole('region', { name: /Open times on Wednesday/ })).getByRole('button', { name: '2:00 PM' })).toBeInTheDocument();
  });

  it('says so when booking is paused', async () => {
    stubBookingFetch({ 'rpc/get_booking_info': () => Response.json({ booking_enabled: false, timezone: 'America/Chicago', horizon_days: 60, min_notice_minutes: 0, cancel_cutoff_minutes: 0, policy: null }) });
    render();
    expect(await screen.findByText(/booking is paused/)).toBeInTheDocument();
  });
});
