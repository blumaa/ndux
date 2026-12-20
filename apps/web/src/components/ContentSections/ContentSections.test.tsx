import { screen } from '@testing-library/react';
import { ContentSections } from './ContentSections';
import { fixtureContent, renderWithContent } from '@/test-utils/content';

describe('ContentSections', () => {
  it('renders text, note and quote blocks in the page language', async () => {
    const sections = fixtureContent().sections.filter((s) => s.pageSlug === 'services');
    renderWithContent(<ContentSections sections={sections} />, { path: '/es/services' });
    expect(await screen.findByRole('heading', { level: 2, name: /precios/i })).toBeInTheDocument();
    expect(screen.getByRole('complementary')).toBeInTheDocument();
    expect(document.querySelector('blockquote')).not.toBeNull();
  });
});
