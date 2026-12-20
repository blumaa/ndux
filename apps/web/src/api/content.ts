import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { env } from '@/lib/env';
import { rpc } from '@/lib/rest';
import { queryKeys } from './queryKeys';
import { siteContentSchema, type Page, type PageSection, type SiteContent } from './contentSchema';

export type * from './contentSchema';

/** All public content, one request. Demo mode reads the committed fixture (no backend). */
export async function fetchSiteContent(signal?: AbortSignal): Promise<SiteContent> {
  if (env.demo) {
    const { default: raw } = await import('./__fixtures__/site-content.json');
    return siteContentSchema.parse(raw);
  }
  return rpc('site_content', {}, siteContentSchema, signal);
}

export const siteContentQuery = queryOptions({
  queryKey: queryKeys.siteContent,
  queryFn: ({ signal }) => fetchSiteContent(signal),
  staleTime: 5 * 60_000,
});

/** Route loaders prime this (ensureQueryData), so it never suspends on navigation. */
export function useSiteContent(): SiteContent {
  return useSuspenseQuery(siteContentQuery).data;
}

/** One page row by slug. Throws: a route only asks for a page the seed guarantees. */
export function usePage(slug: string): Page {
  const page = useSiteContent().pages.find((p) => p.slug === slug);
  if (!page) throw new Error(`page "${slug}" missing from site_content`);
  return page;
}

/** Sections of one page, in sort order (RPC already sorts). */
export function usePageSections(slug: string): PageSection[] {
  return useSiteContent().sections.filter((s) => s.pageSlug === slug);
}
