import { screen, within } from '@testing-library/react';
import { renderWithContent } from '@/test-utils/content';
import { BenefitsPage } from './BenefitsPage';

it('lists benefit groups', () => {
  renderWithContent(<BenefitsPage />);
  const physical = screen.getByRole('region', { name: 'Physical' });
  expect(within(physical).getAllByRole('listitem')).toHaveLength(7);
});
