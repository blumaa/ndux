import { screen, within } from '@testing-library/react';
import { renderWithContent } from '@/test-utils/content';
import { AboutPage } from './AboutPage';

it('shows the welcome text and the credentials timeline', () => {
  renderWithContent(<AboutPage />);
  expect(screen.getByRole('heading', { name: /Hello and Welcome/ })).toBeInTheDocument();
  const creds = screen.getByRole('region', { name: 'Training & credentials' });
  expect(within(creds).getAllByRole('listitem')).toHaveLength(17);
  expect(within(creds).getByText('January 2026–October 2026')).toBeInTheDocument();
  expect(within(creds).getByRole('link', { name: /Cultural Wellness Center/ })).toHaveAttribute('href', 'https://www.culturalwellnesscenter.org');
  expect(within(creds).getByRole('link', { name: /ASDIC/ })).toHaveAttribute('href', 'https://www.asdicircle.org/');
  expect(within(creds).getAllByRole('link')).toHaveLength(2);
});
