import { screen } from '@testing-library/react';
import { ContentSections } from './ContentSections';
import { fixtureContent, renderWithContent } from '@/test-utils/content';

describe('ContentSections', () => {
  it('renders text, note and quote blocks in the page language', async () => {
    const services = fixtureContent().sections.filter((s) => s.pageSlug === 'services');
    const [first] = services;
    if (!first) throw new Error('no services sections');
    // Seed has no quote block any more (faithful restore): add one so all three kinds render.
    const quote = { ...first, id: 'q', kind: 'quote' as const, heading: null, body: { en: '<p>Q</p>', es: '<p>Q</p>' } };
    const sections = [...services, quote];
    renderWithContent(<ContentSections sections={sections} />, { path: '/es/services' });
    expect(await screen.findByRole('heading', { level: 2, name: /precios/i })).toBeInTheDocument();
    expect(screen.getByRole('complementary')).toBeInTheDocument();
    expect(document.querySelector('blockquote')).not.toBeNull();
  });
});
