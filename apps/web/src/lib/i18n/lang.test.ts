import { describe, expect, it } from 'vitest';
import { detectLang, isLang, langFromPath, swapLang } from './lang';

describe('isLang', () => {
  it('accepts only supported codes', () => {
    expect(isLang('en')).toBe(true);
    expect(isLang('es')).toBe(true);
    expect(isLang('fr')).toBe(false);
    expect(isLang(undefined)).toBe(false);
  });
});

describe('detectLang', () => {
  it('stored choice wins', () => {
    expect(detectLang({ stored: 'es', navigatorLanguages: ['en-US'] })).toBe('es');
  });
  it('ignores invalid stored value', () => {
    expect(detectLang({ stored: 'xx', navigatorLanguages: ['es-MX'] })).toBe('es');
  });
  it('uses first supported browser language by base code', () => {
    expect(detectLang({ stored: null, navigatorLanguages: ['fr-FR', 'es-419', 'en'] })).toBe('es');
  });
  it('falls back to en', () => {
    expect(detectLang({ stored: null, navigatorLanguages: [] })).toBe('en');
  });
});

describe('langFromPath', () => {
  it('reads first segment', () => {
    expect(langFromPath('/es/services')).toBe('es');
    expect(langFromPath('/en')).toBe('en');
  });
  it('null when no locale prefix', () => {
    expect(langFromPath('/admin')).toBeNull();
    expect(langFromPath('/')).toBeNull();
  });
});

describe('swapLang', () => {
  it('swaps prefix and keeps rest of path', () => {
    expect(swapLang('/en/services', 'es')).toBe('/es/services');
    expect(swapLang('/es', 'en')).toBe('/en');
    expect(swapLang('/en/writings/my-post', 'es')).toBe('/es/writings/my-post');
  });
  it('prefixes a path that has no locale', () => {
    expect(swapLang('/', 'es')).toBe('/es');
  });
});
