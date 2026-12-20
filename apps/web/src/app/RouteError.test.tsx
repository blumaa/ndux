import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, data, RouterProvider } from 'react-router';
import { RouteError } from './RouteError';
import '@/lib/i18n/config';

function renderThrowing(error: unknown) {
  const router = createMemoryRouter(
    [
      {
        path: '/en',
        loader: () => {
          throw error;
        },
        element: null,
        errorElement: <RouteError />,
      },
    ],
    { initialEntries: ['/en'] },
  );
  render(<RouterProvider router={router} />);
}

describe('RouteError', () => {
  it('shows not found with a link home for a 404', async () => {
    renderThrowing(data('Not found', { status: 404 }));
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/en');
  });

  it('offers reload for anything else', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderThrowing(new Error('boom'));
    await userEvent.click(await screen.findByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalled();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
});
