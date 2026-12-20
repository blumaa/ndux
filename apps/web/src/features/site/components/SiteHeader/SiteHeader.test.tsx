import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteHeader } from './SiteHeader';
import { fixtureContent, renderWithContent } from '@/test-utils/content';

describe('SiteHeader', () => {
  it('lists nav pages in the page language, hides Writings with no posts, links Book', async () => {
    renderWithContent(<SiteHeader langToggle={null} />, { path: '/es/about' });
    const [nav] = await screen.findAllByRole('navigation');
    if (!nav) throw new Error('no navigation');
    expect(within(nav).getByRole('link', { name: /acerca/i })).toHaveAttribute('href', '/es/about');
    expect(within(nav).getByRole('link', { name: /acerca/i })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).queryByRole('link', { name: /escritos/i })).toBeNull();
    expect(screen.getByRole('link', { name: 'Reservar' })).toHaveAttribute('href', '/es/book');
  });

  it('shows Writings once a post exists', async () => {
    const content = fixtureContent();
    content.posts = [{ id: 'p', slug: 'p', title: { en: 'P' }, excerpt: null, body: { en: '' }, imagePath: '', publishedAt: '2026-01-01' }];
    renderWithContent(<SiteHeader langToggle={null} />, { content });
    const [nav] = await screen.findAllByRole('navigation');
    if (!nav) throw new Error('no navigation');
    expect(within(nav).getByRole('link', { name: 'Writings' })).toBeInTheDocument();
  });

  it('opens the mobile drawer', async () => {
    renderWithContent(<SiteHeader langToggle={null} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Open menu', hidden: true }));
    expect(await screen.findByRole('dialog', { name: 'Menu' })).toBeInTheDocument();
  });
});
