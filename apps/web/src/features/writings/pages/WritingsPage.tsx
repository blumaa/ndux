import { EmptyState } from '@mond-design-system/react';
import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSiteContent } from '@/api/content';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { formatDate } from '@/lib/date';
import { useLang, useLangPath, useLocalize } from '@/lib/i18n/useLang';
import styles from './Writings.module.css';

export function WritingsPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const path = useLangPath();
  const l = useLocalize();
  const { posts, settings } = useSiteContent();

  return (
    <>
      <PageIntro slug="writings" />
      <PageShell>
        {posts.length === 0 ? (
          <EmptyState title={t('writings.empty')} level={2} />
        ) : (
          <ul className={styles.list}>
            {posts.map((post) => (
              <li key={post.id}>
                <article className={styles.card}>
                  <h2 className={styles.title}>
                    <RouterLink to={path(`writings/${post.slug}`)}>{l(post.title)}</RouterLink>
                  </h2>
                  <p className={styles.date}>
                    <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, lang, settings.timezone)}</time>
                  </p>
                  {post.excerpt && <p className={styles.excerpt}>{l(post.excerpt)}</p>}
                </article>
              </li>
            ))}
          </ul>
        )}
      </PageShell>
    </>
  );
}
