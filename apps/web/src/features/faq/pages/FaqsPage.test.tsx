import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithContent } from '@/test-utils/content';
import { FaqsPage } from './FaqsPage';

it('renders questions as disclosures', async () => {
  renderWithContent(<FaqsPage />);
  const summary = screen.getByText('What would a session look like for me?');
  const details = summary.closest('details');
  expect(details).not.toHaveAttribute('open');
  await userEvent.click(summary);
  expect(details).toHaveAttribute('open');
});
