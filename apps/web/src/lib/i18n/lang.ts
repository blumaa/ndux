export const LANGS = ['en', 'es'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'en';
export const LANG_STORAGE_KEY = 'wc-lang';

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (LANGS as readonly string[]).includes(value);
}

export function detectLang(input: { stored: string | null; navigatorLanguages: readonly string[] }): Lang {
  if (isLang(input.stored)) return input.stored;
  for (const tag of input.navigatorLanguages) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLang(base)) return base;
  }
  return DEFAULT_LANG;
}

export function langFromPath(pathname: string): Lang | null {
  const first = pathname.split('/')[1];
  return isLang(first) ? first : null;
}

export function swapLang(pathname: string, to: Lang): string {
  const segments = pathname.split('/').filter(Boolean);
  if (isLang(segments[0])) segments.shift();
  return `/${[to, ...segments].join('/')}`;
}
