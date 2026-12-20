import { usePageSections, useSiteContent } from '@/api/content';
import { ContentSections } from '@/components/ContentSections/ContentSections';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { PriceGroups } from '../components/PriceGroups/PriceGroups';
import { ServiceDetail } from '../components/ServiceDetail/ServiceDetail';
import styles from './ServicesPage.module.css';

export function ServicesPage() {
  const { services } = useSiteContent();
  const sections = usePageSections('services');
  const quotes = sections.filter((s) => s.kind === 'quote');
  const rest = sections.filter((s) => s.kind !== 'quote');

  return (
    <>
      <PageIntro slug="services" />
      <PageShell>
        <ContentSections sections={quotes} />
        <div className={styles.list}>
          {services.map((service) => (
            <ServiceDetail key={service.id} service={service} />
          ))}
        </div>
        <PriceGroups />
        <ContentSections sections={rest} />
      </PageShell>
    </>
  );
}
