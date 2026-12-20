import { useLocation } from 'react-router';
import { env } from '@/lib/env';
import { LANGS, DEFAULT_LANG, swapLang } from '@/lib/i18n/lang';
import { useLang } from '@/lib/i18n/useLang';

interface SeoProps {
  title: string;
  description: string;
  noindex?: boolean;
}

/** Per-route head (React 19 hoists these). Google: canonical + reciprocal hreflang incl. x-default, absolute URLs. */
export function Seo({ title, description, noindex }: SeoProps) {
  const { pathname } = useLocation();
  const lang = useLang();
  const url = (to: string) => `${env.siteUrl}${swapLang(pathname, to as typeof lang)}`.replace(/\/$/, '');
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      {noindex ? (
        <meta name="robots" content="noindex" />
      ) : (
        <>
          <link rel="canonical" href={url(lang)} />
          {LANGS.map((l) => (
            <link key={l} rel="alternate" hrefLang={l} href={url(l)} />
          ))}
          <link rel="alternate" hrefLang="x-default" href={url(DEFAULT_LANG)} />
        </>
      )}
    </>
  );
}
