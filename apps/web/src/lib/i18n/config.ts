import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@/locales/en.json';
import es from '@/locales/es.json';
import { DEFAULT_LANG, LANG_STORAGE_KEY, detectLang, langFromPath, type Lang } from './lang';

function readStored(): string | null {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    return null; // storage blocked: fall through to browser languages
  }
}

export function rememberLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // storage blocked: choice still lives in the URL
  }
}

/** URL wins (it is what the page shows); bare `/` falls back to stored, then browser. Mirrors index.html pre-paint script. */
export function initialLang(): Lang {
  return (
    langFromPath(window.location.pathname) ??
    detectLang({ stored: readStored(), navigatorLanguages: navigator.languages ?? [navigator.language] })
  );
}

void i18next.use(initReactI18next).init({
  lng: initialLang(),
  fallbackLng: DEFAULT_LANG,
  resources: {
    en: { translation: en },
    es: { translation: es },
  },
  interpolation: { escapeValue: false },
});

export { i18next as i18n };
