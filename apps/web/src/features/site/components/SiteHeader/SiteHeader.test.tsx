import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteHeader } from './SiteHeader';
import { renderWithContent } from '@/test-utils/content';

describe('SiteHeader', () => {
  it('lists every nav page in the page language, Home first, links Book', async () => {
    renderWithContent(<SiteHeader langToggle={null} />, { path: '/es/about' });
    const [nav] = await screen.findAllByRole('navigation');
    if (!nav) throw new Error('no navigation');
    expect(within(nav).getByRole('link', { name: /acerca/i })).toHaveAttribute('href', '/es/about');
    expect(within(nav).getByRole('link', { name: /acerca/i })).toHaveAttribute('aria-current', 'page');
    const links = within(nav).getAllByRole('link');
    expect(links[0]).toHaveAccessibleName('Inicio');
    expect(links[0]).toHaveAttribute('href', '/es');
    expect(within(nav).getByRole('link', { name: /escritos/i })).toHaveAttribute('href', '/es/writings');
    expect(screen.getByRole('link', { name: 'Reservar' })).toHaveAttribute('href', '/es/book');
  });


  it('opens the mobile drawer', async () => {
    renderWithContent(<SiteHeader langToggle={null} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Open menu', hidden: true }));
    expect(await screen.findByRole('dialog', { name: 'Menu' })).toBeInTheDocument();
  });
});
