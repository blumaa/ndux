import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { LangToggle } from './LangToggle';
import { i18n } from '@/lib/i18n/config';
import { LANG_STORAGE_KEY } from '@/lib/i18n/lang';
import userEvent from '@testing-library/user-event';

describe('LangToggle', () => {
  afterEach(async () => {
    localStorage.clear();
    await i18n.changeLanguage('en');
  });

  it('links to the same page in the other language, keeping query and hash', () => {
    render(
      <MemoryRouter initialEntries={['/en/services?x=1#prices']}>
        <LangToggle />
      </MemoryRouter>,
    );
    const link = screen.getByRole('link', { name: 'Ver este sitio en español' });
    expect(link).toHaveAttribute('href', '/es/services?x=1#prices');
    expect(link).toHaveAttribute('hreflang', 'es');
    expect(link).toHaveTextContent('Español');
  });

  it('remembers the choice only when clicked', async () => {
    render(
      <MemoryRouter initialEntries={['/en']}>
        <LangToggle />
      </MemoryRouter>,
    );
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBeNull();
    await userEvent.click(screen.getByRole('link'));
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('es');
  });
});
