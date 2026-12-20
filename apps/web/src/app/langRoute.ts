import { data, redirect, type LoaderFunctionArgs } from 'react-router';
import { i18n, initialLang } from '@/lib/i18n/config';
import { isLang } from '@/lib/i18n/lang';

/** `/:lang` gate: unknown prefix = 404; known = switch language before first render (no flash of wrong copy). */
export async function langLoader({ params }: LoaderFunctionArgs) {
  const { lang } = params;
  if (!isLang(lang)) throw data('Not found', { status: 404 });
  if (i18n.language !== lang) await i18n.changeLanguage(lang);
  document.documentElement.lang = lang;
  return null;
}

/** Bare `/`: replace with detected language prefix. */
export function rootRedirectLoader() {
  return redirect(`/${initialLang()}`);
}
