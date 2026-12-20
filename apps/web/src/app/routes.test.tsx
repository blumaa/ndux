import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { createRoutes } from './routes';
import { Provider } from './provider';
import { createQueryClient } from './queryClient';
import { fixtureContent, stubContentFetch } from '@/test-utils/content';
import { LANGS } from '@/lib/i18n/lang';
import { PUBLIC_PATHS } from './publicPaths';
import { i18n } from '@/lib/i18n/config';

/** Real table in memory: loaders, lazy chunks and error elements run as in the browser. */
async function renderRoute(path: string) {
  stubContentFetch();
  const client = createQueryClient();
  const router = createMemoryRouter(createRoutes(client), { initialEntries: [path] });
  render(
    <Provider client={client}>
      <RouterProvider router={router} />
    </Provider>,
  );
  await screen.findByRole('main');
  return { router };
}

describe('route table', () => {
  it.each([
    ['/', /^\/(en|es)$/],
    ['/es/nope', /^\/es\/nope$/],
    ['/admin/nope', /^\/admin/],
  ])('boots %s without router warnings (hydrate fallback, element on loader-only routes)', async (path, landed) => {
    stubContentFetch();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const client = createQueryClient();
    const router = createMemoryRouter(createRoutes(client), { initialEntries: [path] });
    render(
      <Provider client={client}>
        <RouterProvider router={router} />
      </Provider>,
    );
    await waitFor(() => expect(router.state.navigation.state).toBe('idle'));
    await waitFor(() => expect(router.state.location.pathname).toMatch(landed));
    const routerWarnings = warn.mock.calls.flat().filter((m) => /HydrateFallback|does not have an element/.test(String(m)));
    warn.mockRestore();
    expect(routerWarnings).toEqual([]);
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await i18n.changeLanguage('en');
  });

  it('serves the home page under /en inside the public layout', async () => {
    await renderRoute('/en');
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
  });

  it('renders Spanish chrome under /es', async () => {
    await renderRoute('/es');
    expect(await screen.findByRole('link', { name: 'Saltar al contenido' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('es');
  });

  it('redirects bare / to a language', async () => {
    const { router } = await renderRoute('/');
    await waitFor(() => expect(router.state.location.pathname).toBe('/en'));
  });

  it('keeps the site chrome on an unknown page and marks it noindex', async () => {
    await renderRoute('/en/no-such-page');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toBeInTheDocument();
    await waitFor(() =>
      expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex'),
    );
  });

  it.each([
    ['/en/services', 'Services and Pricing'],
    ['/en/benefits', 'Therapeutic Benefits'],
    ['/en/classes', 'Classes'],
    ['/en/about', 'About'],
    ['/en/faqs', 'FAQs'],
    ['/en/writings', 'Writings'],
    ['/en/contact', 'Contact'],
    ['/es/services', 'Servicios y precios'],
  ])('serves %s', async (path, title) => {
    await renderRoute(path);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  // Sitemap lists PUBLIC_PATHS: each one must be a real page in every language, never the 404 view.
  it.each(LANGS.flatMap((lang) => PUBLIC_PATHS.map((path) => [lang, path] as const)))('sitemap page /%s/%s renders', async (lang, path) => {
    await renderRoute(path ? `/${lang}/${path}` : `/${lang}`);
    const page = fixtureContent().pages.find((p) => p.slug === (path || 'home'));
    const title = page?.title[lang] ?? page?.title.en;
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it('answers an unknown post slug with not found', async () => {
    await renderRoute('/en/writings/nope');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('shows the site footer', async () => {
    await renderRoute('/en');
    expect(await screen.findByRole('contentinfo')).toHaveTextContent(/612-710-8248/);
  });

  it('answers an unknown language prefix with not found', async () => {
    await renderRoute('/fr/services');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
