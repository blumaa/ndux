// robots.txt. Admin + manage links (private token pages) never crawled. Sitemap URL must be absolute.
export function buildRobots(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  return ['User-agent: *', 'Disallow: /admin', 'Disallow: /*/manage', '', `Sitemap: ${base}/sitemap.xml`, ''].join('\n');
}
