// sitemap.xml with hreflang alternates (Google: "Tell Google about localized versions", sitemap method).
// Static pages only; posts join via the `sitemap` Edge Function once Writings has content (BACKLOG).

export function buildSitemap(siteUrl: string, paths: readonly string[], langs: readonly string[], defaultLang: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  const href = (lang: string, path: string) => (path ? `${base}/${lang}/${path}` : `${base}/${lang}`);
  const urls = paths.flatMap((path) => {
    const alternates = [
      ...langs.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${href(l, path)}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${href(defaultLang, path)}"/>`,
    ].join('\n');
    return langs.map((lang) => `  <url>\n    <loc>${href(lang, path)}</loc>\n${alternates}\n  </url>`);
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
