import type { ReactNode } from 'react';
import { usePage, useSiteContent } from '@/api/content';
import { PageHero } from '@/components/PageHero/PageHero';
import { Seo } from '@/components/Seo/Seo';
import { useLocalize } from '@/lib/i18n/useLang';

/** Head tags + hero from one `pages` row: every page's title/description/photo is admin-editable in one place. */
export function PageIntro({ slug, children }: { slug: string; children?: ReactNode }) {
  const l = useLocalize();
  const page = usePage(slug);
  const { settings } = useSiteContent();
  const title = l(page.title);
  const caption = l(page.heroCaption);
  return (
    <>
      <Seo title={slug === 'home' ? title : `${title} · Wild Crocus`} description={l(page.description)} />
      <PageHero
        eyebrow={slug === 'home' ? l(settings.tagline) : undefined}
        title={title}
        lead={l(page.description)}
        imagePath={page.heroPath}
        imageAlt={caption.replace(/^.*?:\s*/, '')}
        caption={caption}
      >
        {children}
      </PageHero>
    </>
  );
}
