import { screen } from '@testing-library/react';
import { renderWithContent } from '@/test-utils/content';
import { SiteFooter } from './SiteFooter';

describe('SiteFooter', () => {
  it('shows contact facts as links', () => {
    renderWithContent(<SiteFooter />);
    expect(screen.getByRole('link', { name: /612-710-8248/ })).toHaveAttribute('href', 'tel:+16127108248');
    expect(screen.getByRole('link', { name: /nmduxbury@gmail.com/ })).toHaveAttribute('href', 'mailto:nmduxbury@gmail.com');
    expect(screen.getByText(/314 Clifton/)).toBeInTheDocument();
  });

  it('emits LocalBusiness JSON-LD', () => {
    const { container } = renderWithContent(<SiteFooter />);
    const ld = container.querySelector('script[type="application/ld+json"]');
    expect(JSON.parse(ld?.textContent ?? '{}').name).toMatch(/Wild Crocus/);
  });

  it('localizes headings in Spanish', () => {
    renderWithContent(<SiteFooter />, { path: '/es' });
    expect(screen.getByRole('heading', { name: 'Contacto' })).toBeInTheDocument();
  });
});
