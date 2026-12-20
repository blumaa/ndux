import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { ReactNode } from 'react';
import { useLang, useLangPath } from './useLang';

const at = (path: string) => ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>;

describe('useLang', () => {
  it('reads the URL prefix', () => {
    expect(renderHook(useLang, { wrapper: at('/es/about') }).result.current).toBe('es');
  });
  it('defaults to en off-prefix', () => {
    expect(renderHook(useLang, { wrapper: at('/admin') }).result.current).toBe('en');
  });
  it('builds prefixed paths', () => {
    const to = renderHook(useLangPath, { wrapper: at('/es') }).result.current;
    expect(to('/book')).toBe('/es/book');
    expect(to('book')).toBe('/es/book');
    expect(to()).toBe('/es');
  });
});
