import { useSiteContent } from '@/api/content';
import { useLangPath, useLocalize } from '@/lib/i18n/useLang';

export interface NavItem {
  slug: string;
  label: string;
  to: string;
  /** Home matches only its exact path, not every page under it. */
  end: boolean;
}

/** Nav from `pages.show_in_nav` (admin toggles), in page order, Home included (old-site nav). */
export function useNavItems(): NavItem[] {
  const { pages } = useSiteContent();
  const l = useLocalize();
  const path = useLangPath();
  return pages
    .filter((p) => p.showInNav)
    .map((p) => {
      const home = p.slug === 'home';
      return { slug: p.slug, label: l(p.navLabel), to: path(home ? '' : p.slug), end: home };
    });
}
