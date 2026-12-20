import { usePageSections, useSiteContent } from '@/api/content';
import { ContentSections } from '@/components/ContentSections/ContentSections';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { PriceGroups } from '../components/PriceGroups/PriceGroups';
import { ServiceDetail } from '../components/ServiceDetail/ServiceDetail';
import styles from './ServicesPage.module.css';

// Old-site order: services, pricing intro (text sections), price list, notes (tips).
export function ServicesPage() {
  const { services } = useSiteContent();
  const sections = usePageSections('services');
  const notes = sections.filter((s) => s.kind === 'note');
  const intro = sections.filter((s) => s.kind !== 'note');

  return (
    <>
      <PageIntro slug="services" />
      <PageShell>
        <div className={styles.list}>
          {services.map((service) => (
            <ServiceDetail key={service.id} service={service} />
          ))}
        </div>
        <ContentSections sections={intro} />
        <PriceGroups />
        <ContentSections sections={notes} />
      </PageShell>
    </>
  );
}
