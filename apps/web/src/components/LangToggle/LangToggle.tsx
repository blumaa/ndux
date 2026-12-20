import { Link } from '@mond-design-system/react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useLocation } from 'react-router';
import { rememberLang } from '@/lib/i18n/config';
import { swapLang, type Lang } from '@/lib/i18n/lang';

/** Same page, other language. Real link (crawlable, hreflang); saves choice only on click. */
export function LangToggle() {
  const { t, i18n } = useTranslation();
  const { pathname, search, hash } = useLocation();
  const to: Lang = i18n.language === 'es' ? 'en' : 'es';

  return (
    <Link
      as={RouterLink}
      variant="standalone"
      to={`${swapLang(pathname, to)}${search}${hash}`}
      hrefLang={to}
      lang={to}
      aria-label={t('lang.switchLabel')}
      onClick={() => rememberLang(to)}
    >
      {t('lang.switchTo')}
    </Link>
  );
}
