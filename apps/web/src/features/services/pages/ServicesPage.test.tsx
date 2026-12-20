import { screen, within } from '@testing-library/react';
import { renderWithContent } from '@/test-utils/content';
import { ServicesPage } from './ServicesPage';

describe('ServicesPage', () => {
  it('lists every service with an anchor; bookable ones link to booking', () => {
    renderWithContent(<ServicesPage />);
    const massage = screen.getByRole('article', { name: 'Whole-Being Massage' });
    expect(massage).toHaveAttribute('id', 'whole-being-massage');
    expect(within(massage).queryByText(/60 min|\$100/)).not.toBeInTheDocument();
    expect(within(massage).getByRole('link', { name: /Book this/ })).toHaveAttribute(
      'href',
      '/en/book?service=whole-being-massage',
    );
    const ritual = screen.getByRole('article', { name: 'Ritual and Ceremony' });
    expect(within(ritual).queryByRole('link', { name: /Book this/ })).not.toBeInTheDocument();
  });

  it('shows price groups in USD', () => {
    renderWithContent(<ServicesPage />);
    const group = screen.getByRole('region', { name: 'Bodywork sessions' });
    expect(within(group).getByText('$140')).toBeInTheDocument();
    expect(within(group).getByText('Prices include tax.')).toBeInTheDocument();
  });

  it('keeps the old page order: services, pricing intro, price list, tips', () => {
    renderWithContent(<ServicesPage />);
    const coaching = screen.getByRole('article', { name: 'Mind-Body Coaching Sessions' });
    expect(within(coaching).getByText(/Veterinary Behavior Specialties/)).toBeInTheDocument();
    const intro = screen.getByRole('heading', { name: 'Pricing info' });
    const prices = screen.getByRole('region', { name: 'Bodywork sessions' });
    const tips = screen.getByRole('heading', { name: 'Tips or no tips?' });
    expect(coaching.compareDocumentPosition(intro) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(intro.compareDocumentPosition(prices) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(prices.compareDocumentPosition(tips) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders in Spanish', () => {
    renderWithContent(<ServicesPage />, { path: '/es/services' });
    expect(screen.getByRole('region', { name: 'Sesiones de trabajo corporal' })).toBeInTheDocument();
  });
});
