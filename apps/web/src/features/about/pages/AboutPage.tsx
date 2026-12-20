import { useTranslation } from 'react-i18next';
import { usePageSections, useSiteContent } from '@/api/content';
import { ContentSections } from '@/components/ContentSections/ContentSections';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { SectionTitle } from '@/components/SectionTitle/SectionTitle';
import { useLocalize } from '@/lib/i18n/useLang';
import styles from './AboutPage.module.css';

export function AboutPage() {
  const { t } = useTranslation();
  const l = useLocalize();
  const { credentials } = useSiteContent();
  const sections = usePageSections('about');

  return (
    <>
      <PageIntro slug="about" />
      <PageShell>
        <ContentSections sections={sections} />
        {credentials.length > 0 && (
          <section aria-labelledby="credentials-title">
            <SectionTitle id="credentials-title">{t('about.credentialsTitle')}</SectionTitle>
            <ol className={styles.timeline}>
              {credentials.map((c) => (
                <li key={c.id} className={styles.item}>
                  <span className={styles.period}>{c.period}</span>
                  <span className={styles.title}>
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noopener noreferrer">
                        {l(c.title)}
                      </a>
                    ) : (
                      l(c.title)
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </PageShell>
    </>
  );
}
