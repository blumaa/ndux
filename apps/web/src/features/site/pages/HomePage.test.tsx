import { screen, within } from '@testing-library/react';
import { fixtureContent, renderWithContent } from '@/test-utils/content';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  it('leads with the business, a book CTA and featured services', () => {
    renderWithContent(<HomePage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Wild Crocus/);
    expect(screen.getByRole('link', { name: 'Book a session' })).toHaveAttribute('href', '/en/book');
    const services = screen.getByRole('region', { name: 'Ways we can work together' });
    expect(within(services).getByRole('link', { name: /Whole-Being Massage/ })).toHaveAttribute(
      'href',
      '/en/services#whole-being-massage',
    );
    expect(within(services).queryByText('Reiki')).not.toBeInTheDocument();
    expect(within(services).queryByText(/\$\d/)).not.toBeInTheDocument();
  });

  it('links to client reviews and the old page shortcuts', () => {
    const content = fixtureContent();
    renderWithContent(<HomePage />, { content });
    expect(screen.getByRole('link', { name: /See client reviews/ })).toHaveAttribute('href', content.settings.reviewsUrl);
    const more = screen.getByRole('navigation', { name: 'More about Wild Crocus' });
    expect(within(more).getByRole('link', { name: /Contact Information/ })).toHaveAttribute('href', '/en/contact');
    expect(within(more).getByRole('link', { name: /Description of Services and Pricing/ })).toHaveAttribute('href', '/en/services');
    expect(within(more).getByRole('link', { name: /The Therapist/ })).toHaveAttribute('href', '/en/about');
  });

  it('shows testimonials and the studio address', () => {
    renderWithContent(<HomePage />);
    expect(screen.getByRole('heading', { name: /Kind words/ })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Visit the studio' })).toHaveTextContent(/314 Clifton/);
  });
});
