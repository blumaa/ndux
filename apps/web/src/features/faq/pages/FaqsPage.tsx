import { useTranslation } from 'react-i18next';
import { usePageSections, useSiteContent } from '@/api/content';
import { ContentSections } from '@/components/ContentSections/ContentSections';
import { Icon } from '@/components/Icon/Icon';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { RichText } from '@/components/RichText/RichText';
import { SectionTitle } from '@/components/SectionTitle/SectionTitle';
import { useLocalize } from '@/lib/i18n/useLang';
import styles from './FaqsPage.module.css';

/** Native <details>: keyboard + screen reader disclosure for free, works before JS hydrates nothing. */
export function FaqsPage() {
  const { t } = useTranslation();
  const l = useLocalize();
  const { faqs } = useSiteContent();
  const sections = usePageSections('faqs');

  return (
    <>
      <PageIntro slug="faqs" />
      <PageShell>
        <section aria-labelledby="faqs-title">
          <SectionTitle id="faqs-title">{t('faqs.title')}</SectionTitle>
          <div className={styles.list}>
            {faqs.map((faq) => (
              <details key={faq.id} className={styles.item}>
                <summary className={styles.question}>
                  <span>{l(faq.question)}</span>
                  <Icon name="chevron-down" />
                </summary>
                <RichText html={l(faq.answer)} className={styles.answer} />
              </details>
            ))}
          </div>
        </section>
        <ContentSections sections={sections} />
      </PageShell>
    </>
  );
}
