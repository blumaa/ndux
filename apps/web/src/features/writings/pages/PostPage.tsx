import { Link as RouterLink, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSiteContent } from '@/api/content';
import { Icon } from '@/components/Icon/Icon';
import { MediaImage } from '@/components/MediaImage/MediaImage';
import { PageShell } from '@/components/PageShell/PageShell';
import { RichText } from '@/components/RichText/RichText';
import { Seo } from '@/components/Seo/Seo';
import { formatDate } from '@/lib/date';
import { useLang, useLangPath, useLocalize } from '@/lib/i18n/useLang';
import styles from './Writings.module.css';

/** Route loader 404s unknown slugs, so the post is always here. */
export function PostPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const lang = useLang();
  const path = useLangPath();
  const l = useLocalize();
  const { posts, settings } = useSiteContent();
  const post = posts.find((p) => p.slug === slug);
  if (!post) throw new Error(`post ${slug} missing`);
  const title = l(post.title);

  return (
    <PageShell>
      <Seo title={`${title} · Wild Crocus`} description={l(post.excerpt)} />
      <article className={styles.post}>
        <RouterLink to={path('writings')} className={styles.back}>
          <Icon name="chevron-left" /> {t('writings.back')}
        </RouterLink>
        <h1 className={styles.postTitle}>{title}</h1>
        <p className={styles.date}>
          {t('writings.published', { date: formatDate(post.publishedAt, lang, settings.timezone) })}
        </p>
        <MediaImage path={post.imagePath} alt="" priority />
        <RichText html={l(post.body)} />
      </article>
    </PageShell>
  );
}
