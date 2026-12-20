import { usePageSections, useSiteContent } from '@/api/content';
import { ContentSections } from '@/components/ContentSections/ContentSections';
import { Icon } from '@/components/Icon/Icon';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { useLocalize } from '@/lib/i18n/useLang';
import styles from './BenefitsPage.module.css';

export function BenefitsPage() {
  const l = useLocalize();
  const { benefitGroups } = useSiteContent();
  const sections = usePageSections('benefits');

  return (
    <>
      <PageIntro slug="benefits" />
      <PageShell>
        <ContentSections sections={sections} />
        <div className={styles.grid}>
          {benefitGroups.map((group) => {
            const id = `benefit-${group.id}`;
            return (
              <section key={group.id} aria-labelledby={id} className={styles.group}>
                <h2 id={id} className={styles.name}>{l(group.name)}</h2>
                <ul className={styles.items}>
                  {group.items.map((item, i) => (
                    <li key={i}>
                      <Icon name="check" />
                      <span>{l(item)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </PageShell>
    </>
  );
}
