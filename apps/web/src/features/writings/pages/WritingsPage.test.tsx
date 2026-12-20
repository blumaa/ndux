import { screen } from '@testing-library/react';
import { fixtureContent, renderWithContent } from '@/test-utils/content';
import { WritingsPage } from './WritingsPage';
import { PostPage } from './PostPage';

const post = {
  id: 'p1',
  slug: 'first-light',
  title: { en: 'First light', es: 'Primera luz' },
  excerpt: { en: 'On spring.', es: 'Sobre la primavera.' },
  body: { en: '<p>Body text</p>', es: '<p>Texto</p>' },
  imagePath: '',
  publishedAt: '2026-03-01T12:00:00Z',
};

describe('writings', () => {
  it('shows an empty state with no posts', () => {
    renderWithContent(<WritingsPage />);
    expect(screen.getByText(/No writings yet/)).toBeInTheDocument();
  });
  it('lists posts linking to their page', () => {
    const content = fixtureContent();
    content.posts = [post];
    renderWithContent(<WritingsPage />, { content });
    expect(screen.getByRole('link', { name: 'First light' })).toHaveAttribute('href', '/en/writings/first-light');
  });
  it('renders a post by slug', () => {
    const content = fixtureContent();
    content.posts = [post];
    renderWithContent(<PostPage />, { content, path: '/es/writings/first-light', routePath: '/:lang/writings/:slug' });
    expect(screen.getByRole('heading', { level: 1, name: 'Primera luz' })).toBeInTheDocument();
    expect(screen.getByText('Texto')).toBeInTheDocument();
  });
});
