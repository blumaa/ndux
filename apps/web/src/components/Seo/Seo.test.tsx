import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { Seo } from './Seo';

const head = (sel: string) => document.head.querySelector(sel);

describe('Seo', () => {
  it('writes title, description, canonical and reciprocal hreflang with absolute URLs', () => {
    render(
      <MemoryRouter initialEntries={['/es/services']}>
        <Seo title="Servicios" description="Desc" />
      </MemoryRouter>,
    );
    expect(document.title).toBe('Servicios');
    expect(head('meta[name="description"]')).toHaveAttribute('content', 'Desc');
    expect(head('link[rel="canonical"]')).toHaveAttribute('href', 'https://wildcrocus.test/es/services');
    expect(head('link[hreflang="en"]')).toHaveAttribute('href', 'https://wildcrocus.test/en/services');
    expect(head('link[hreflang="es"]')).toHaveAttribute('href', 'https://wildcrocus.test/es/services');
    expect(head('link[hreflang="x-default"]')).toHaveAttribute('href', 'https://wildcrocus.test/en/services');
    expect(head('meta[name="robots"]')).toBeNull();
  });

  it('home URL has no trailing slash', () => {
    render(
      <MemoryRouter initialEntries={['/en']}>
        <Seo title="Home" description="d" />
      </MemoryRouter>,
    );
    expect(head('link[rel="canonical"]')).toHaveAttribute('href', 'https://wildcrocus.test/en');
  });

  it('noindex replaces canonical/hreflang', () => {
    render(
      <MemoryRouter initialEntries={['/en/manage']}>
        <Seo title="Manage" description="d" noindex />
      </MemoryRouter>,
    );
    expect(head('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect(head('link[rel="canonical"]')).toBeNull();
  });
});
