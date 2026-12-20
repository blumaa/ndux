import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { localize, type Localized } from '@/lib/localize';
import { DEFAULT_LANG, isLang, langFromPath, type Lang } from './lang';

/** Page language from the URL prefix: the URL is the source of truth, i18n follows it (langLoader). */
export function useLang(): Lang {
  return langFromPath(useLocation().pathname) ?? DEFAULT_LANG;
}

/** `/x` → `/<lang>/x`. Empty path = language home. */
export function useLangPath(): (path?: string) => string {
  const lang = useLang();
  return (path = '') => `/${lang}${path && !path.startsWith('/') ? '/' : ''}${path}`.replace(/\/$/, '') || `/${lang}`;
}

/** Bound `localize` for the page language. */
export function useLocalize(): (field: Localized | null | undefined) => string {
  const lang = useLang();
  return (field) => localize(field, lang);
}

/** Admin has no URL prefix: its language is i18n's (set by the admin's language choice). */
export function useUiLang(): Lang {
  const { i18n } = useTranslation();
  return isLang(i18n.language) ? i18n.language : DEFAULT_LANG;
}
