import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { createRoutes } from './routes';
import { Provider } from './provider';
import { createQueryClient } from './queryClient';

/* Signed-out Supabase: INITIAL_SESSION fires with no session, like a fresh browser. */
vi.mock('@/lib/supabase', () => ({
  getSupabase: () => ({
    auth: {
      onAuthStateChange: (cb: (event: string, session: null) => void) => {
        queueMicrotask(() => cb('INITIAL_SESSION', null));
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
    },
  }),
}));

function renderAt(path: string) {
  const client = createQueryClient();
  const router = createMemoryRouter(createRoutes(client), { initialEntries: [path] });
  render(
    <Provider client={client}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return router;
}

describe('admin routes', () => {
  it('sends a signed-out visitor from an admin page to login, keeping the target', async () => {
    const router = renderAt('/admin/media');
    expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/login');
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent('/admin/media')}`);
  });

  it('marks the login page noindex', async () => {
    renderAt('/admin/login');
    await screen.findByRole('heading', { name: 'Admin sign in' });
    await waitFor(() =>
      expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex'),
    );
  });
});

describe('admin route table', () => {
  const paths = (routes: RouteObject[], base = ''): string[] =>
    routes.flatMap((r) => {
      const here = r.path ? (r.path.startsWith('/') ? r.path : `${base}/${r.path}`) : base;
      return [...(r.path ? [here] : []), ...paths(r.children ?? [], here)];
    });

  it.each([
    '/admin/appointments',
    '/admin/appointments/new',
    '/admin/appointments/:id',
    '/admin/clients',
    '/admin/clients/:key',
    '/admin/booking-settings',
  ])('has %s', (path) => {
    expect(paths(createRoutes(createQueryClient()))).toContain(path);
  });
});
