import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { ButtonLink } from './ButtonLink';

it('navigates client-side through the router', async () => {
  const router = createMemoryRouter(
    [
      { path: '/', element: <ButtonLink to="/next">Go</ButtonLink> },
      { path: '/next', element: <p>arrived</p> },
    ],
    { initialEntries: ['/'] },
  );
  render(<RouterProvider router={router} />);
  expect(screen.getByRole('link', { name: 'Go' })).toHaveAttribute('href', '/next');
  await userEvent.click(screen.getByRole('link', { name: 'Go' }));
  expect(await screen.findByText('arrived')).toBeInTheDocument();
});

it('opens external links in a new tab safely', () => {
  render(<ButtonLink href="https://maps.example" external>Map</ButtonLink>);
  const link = screen.getByRole('link', { name: 'Map' });
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});
