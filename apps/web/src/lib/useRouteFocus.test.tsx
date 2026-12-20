import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router';
import { useRouteFocus } from './useRouteFocus';

function Frame() {
  useRouteFocus('main');
  return (
    <>
      <Link to="/b">go</Link>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}

it('moves focus to main after client navigation, not on first load', async () => {
  const router = createMemoryRouter(
    [{ element: <Frame />, children: [{ path: '/a', element: <p>A</p> }, { path: '/b', element: <p>B</p> }] }],
    { initialEntries: ['/a'] },
  );
  render(<RouterProvider router={router} />);
  expect(screen.getByRole('main')).not.toHaveFocus();
  await userEvent.click(screen.getByRole('link', { name: 'go' }));
  expect(await screen.findByText('B')).toBeInTheDocument();
  expect(screen.getByRole('main')).toHaveFocus();
});
