import { useSiteContent } from '@/api/content';
import { useLocalize } from '@/lib/i18n/useLang';

export interface NavItem {
  slug: string;
  label: string;
}

/** Nav from `pages.show_in_nav` (admin toggles), in page order. Home = logo. Writings hidden until a post exists. */
export function useNavItems(): NavItem[] {
  const { pages, posts } = useSiteContent();
  const l = useLocalize();
  return pages
    .filter((p) => p.showInNav && p.slug !== 'home' && (p.slug !== 'writings' || posts.length > 0))
    .map((p) => ({ slug: p.slug, label: l(p.navLabel) }));
}
