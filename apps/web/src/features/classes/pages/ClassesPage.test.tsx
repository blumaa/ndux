import { screen } from '@testing-library/react';
import { fixtureContent, renderWithContent } from '@/test-utils/content';
import { ClassesPage } from './ClassesPage';

describe('ClassesPage', () => {
  it('shows active classes', () => {
    renderWithContent(<ClassesPage />);
    expect(screen.getByRole('heading', { name: 'Monthly New Moon Circles' })).toBeInTheDocument();
  });
  it('shows an empty state when none', () => {
    const content = fixtureContent();
    content.classes = [];
    renderWithContent(<ClassesPage />, { content });
    expect(screen.getByText(/No classes scheduled/)).toBeInTheDocument();
  });
});
