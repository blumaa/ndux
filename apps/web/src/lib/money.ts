import type { Lang } from './i18n/lang';

const LOCALE: Record<Lang, string> = { en: 'en-US', es: 'es-US' };

/** Cents → "$100" / "$45.50". Business is in the US: always USD, locale only shapes the text. */
export function formatPrice(cents: number, lang: Lang): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat(LOCALE[lang], {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}
