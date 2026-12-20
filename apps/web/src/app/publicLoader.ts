import type { QueryClient } from '@tanstack/react-query';
import { data, type LoaderFunctionArgs } from 'react-router';
import { siteContentQuery } from '@/api/content';
import { i18n } from '@/lib/i18n/config';
import { applySiteCopy } from '@/lib/i18n/siteCopy';
import { langLoader } from './langRoute';

/** `/:lang` frame: language gate, then all public content + admin copy overlay before first paint. */
export function publicLoader(queryClient: QueryClient) {
  return async (args: LoaderFunctionArgs) => {
    await langLoader(args);
    const content = await queryClient.ensureQueryData(siteContentQuery);
    applySiteCopy(i18n, content.copy);
    return null;
  };
}

/** `writings/:slug`: unknown slug is a real 404 (noindex), not an empty page. */
export function postLoader(queryClient: QueryClient) {
  return async ({ params }: LoaderFunctionArgs) => {
    const { posts } = await queryClient.ensureQueryData(siteContentQuery);
    if (!posts.some((p) => p.slug === params.slug)) throw data('Not found', { status: 404 });
    return null;
  };
}
