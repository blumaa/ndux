import { DEFAULT_LANG, type Lang } from './i18n/lang';

/** Every translatable DB field: jsonb `{ en, es }`. EN required, ES optional. */
export type Localized = { en: string; es?: string | null };

/** SSOT for picking a language from a Localized field. Blank translation falls back to EN. */
export function localize(field: Localized | null | undefined, lang: Lang): string {
  if (!field) return '';
  const value = field[lang];
  if (typeof value === 'string' && value.trim() !== '') return value;
  return field[DEFAULT_LANG] ?? '';
}
