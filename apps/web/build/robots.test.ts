import { buildRobots } from './robots';

it('allows the site, blocks admin + transactional pages, points at the sitemap', () => {
  const txt = buildRobots('https://example.com/');
  expect(txt).toContain('User-agent: *');
  expect(txt).toContain('Disallow: /admin');
  expect(txt).toContain('Disallow: /*/manage');
  expect(txt).toContain('Sitemap: https://example.com/sitemap.xml');
});
