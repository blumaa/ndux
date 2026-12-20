import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryRouter, isRouteErrorResponse } from 'react-router';
import { i18n } from '@/lib/i18n/config';
import { langLoader, rootRedirectLoader } from './langRoute';

const args = (params: Record<string, string>, url = 'https://x.test/') =>
  ({ params, request: new Request(url), context: undefined }) as unknown as Parameters<typeof langLoader>[0];

describe('langLoader', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    document.documentElement.lang = 'en';
  });

  it('switches i18n + <html lang> before render', async () => {
    await langLoader(args({ lang: 'es' }));
    expect(i18n.language).toBe('es');
    expect(document.documentElement.lang).toBe('es');
  });

  it('router turns an unknown prefix into a 404 route error', async () => {
    const router = createMemoryRouter([{ id: 'lang', path: '/:lang', loader: langLoader }], {
      initialEntries: ['/fr'],
    });
    await router.initialize();
    await vi.waitFor(() => expect(router.state.initialized).toBe(true));
    const error = router.state.errors?.lang;
    expect(isRouteErrorResponse(error) && error.status).toBe(404);
    router.dispose();
  });
});

describe('rootRedirectLoader', () => {
  beforeEach(() => localStorage.clear());

  it('redirects / to the stored language', () => {
    localStorage.setItem('wc-lang', 'es');
    const res = rootRedirectLoader();
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/es');
  });

  it('falls back to en', () => {
    Object.defineProperty(navigator, 'languages', { value: ['de-DE'], configurable: true });
    expect(rootRedirectLoader().headers.get('Location')).toBe('/en');
  });
});
