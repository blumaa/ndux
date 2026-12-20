import { EmptyState } from '@mond-design-system/react';
import { useTranslation } from 'react-i18next';
import { usePageSections, useSiteContent } from '@/api/content';
import { ContentSections } from '@/components/ContentSections/ContentSections';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { RichText } from '@/components/RichText/RichText';
import { useLocalize } from '@/lib/i18n/useLang';
import styles from './ClassesPage.module.css';

export function ClassesPage() {
  const { t } = useTranslation();
  const l = useLocalize();
  const { classes } = useSiteContent();
  const sections = usePageSections('classes');

  return (
    <>
      <PageIntro slug="classes" />
      <PageShell>
        {classes.length === 0 ? (
          <EmptyState title={t('classes.none')} level={2} />
        ) : (
          classes.map((klass) => {
            const id = `class-${klass.id}`;
            return (
              <article key={klass.id} aria-labelledby={id} className={styles.class}>
                <h2 id={id} className={styles.title}>{l(klass.title)}</h2>
                {klass.summary && <p className={styles.summary}>{l(klass.summary)}</p>}
                <RichText html={l(klass.body)} />
              </article>
            );
          })
        )}
        <ContentSections sections={sections} />
      </PageShell>
    </>
  );
}
