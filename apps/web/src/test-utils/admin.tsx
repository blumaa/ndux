import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@mond-design-system/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { i18n } from '@/lib/i18n/config';

/** Admin UI under query + toast providers and a memory router. Extra routes catch redirects. */
export function renderAdmin(
  ui: ReactElement,
  { path = '/admin', routePath = '/admin/*', extra = [] as { path: string; element: ReactElement }[] } = {},
) {
  void i18n.changeLanguage('en');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const router = createMemoryRouter([{ path: routePath, element: ui }, ...extra], { initialEntries: [path] });
  return {
    client,
    router,
    ...render(
      <QueryClientProvider client={client}>
        <ToastProvider regionLabel="Notifications" dismissLabel="Dismiss">
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>,
    ),
  };
}
