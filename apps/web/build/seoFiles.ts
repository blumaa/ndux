import type { Plugin } from 'vite';
import { DEFAULT_LANG, LANGS } from '../src/lib/i18n/lang.ts';
import { PUBLIC_PATHS } from '../src/app/publicPaths.ts';
import { buildRobots } from './robots.ts';
import { buildSitemap } from './sitemap.ts';

/** Emits sitemap.xml + robots.txt into dist from VITE_SITE_URL. Without it (local verify) nothing is emitted. */
export function seoFiles(siteUrl: string | undefined): Plugin {
  return {
    name: 'wc-seo-files',
    apply: 'build',
    generateBundle() {
      if (!siteUrl) {
        this.warn('VITE_SITE_URL unset: sitemap.xml + robots.txt not emitted');
        return;
      }
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap(siteUrl, PUBLIC_PATHS, LANGS, DEFAULT_LANG) });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: buildRobots(siteUrl) });
    },
  };
}
