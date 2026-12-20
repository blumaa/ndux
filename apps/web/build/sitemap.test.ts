import { buildSitemap } from './sitemap';

describe('buildSitemap', () => {
  const xml = buildSitemap('https://example.com', ['', 'about'], ['en', 'es'], 'en');

  it('lists every page in every language', () => {
    for (const loc of ['https://example.com/en', 'https://example.com/es', 'https://example.com/en/about', 'https://example.com/es/about']) {
      expect(xml).toContain(`<loc>${loc}</loc>`);
    }
  });

  it('gives each URL reciprocal hreflang alternates plus x-default', () => {
    const about = xml.split('<url>').find((u) => u.includes('<loc>https://example.com/es/about</loc>'));
    expect(about).toContain('<xhtml:link rel="alternate" hreflang="en" href="https://example.com/en/about"/>');
    expect(about).toContain('<xhtml:link rel="alternate" hreflang="es" href="https://example.com/es/about"/>');
    expect(about).toContain('<xhtml:link rel="alternate" hreflang="x-default" href="https://example.com/en/about"/>');
  });

  it('declares the sitemap and xhtml namespaces', () => {
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/);
    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
  });
});
