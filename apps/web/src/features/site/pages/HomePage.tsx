import { useTranslation } from 'react-i18next';
import { usePageSections, useSiteContent } from '@/api/content';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { Icon } from '@/components/Icon/Icon';
import { ContentSections } from '@/components/ContentSections/ContentSections';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { SectionTitle } from '@/components/SectionTitle/SectionTitle';
import { ServiceCard } from '@/components/ServiceCard/ServiceCard';
import { TestimonialList } from '@/components/TestimonialList/TestimonialList';
import { useLangPath } from '@/lib/i18n/useLang';
import { HomeShortcuts } from '../components/HomeShortcuts/HomeShortcuts';
import { VisitBlock } from '../components/VisitBlock/VisitBlock';
import styles from './HomePage.module.css';

export function HomePage() {
  const { t } = useTranslation();
  const path = useLangPath();
  const { services, testimonials, settings } = useSiteContent();
  const sections = usePageSections('home');
  const featured = services.filter((s) => s.featured);

  return (
    <>
      <PageIntro slug="home">
        <ButtonLink to={path('book')} variant="primary" shape="pill" size="lg">
          {t('home.ctaBook')}
        </ButtonLink>
        {settings.reviewsUrl && (
          <ButtonLink href={settings.reviewsUrl} external variant="secondary" shape="pill" size="lg">
            {t('home.ctaReviews')} <Icon name="external-link" label={t('common.opensNewTab')} />
          </ButtonLink>
        )}
      </PageIntro>

      <PageShell>
        <ContentSections sections={sections} />
        <HomeShortcuts />
      </PageShell>

      {featured.length > 0 && (
        <section aria-labelledby="home-services" className={styles.services}>
          <div className={styles.inner}>
            <SectionTitle id="home-services">{t('home.servicesTitle')}</SectionTitle>
            <ul className={styles.grid}>
              {featured.map((service) => (
                <li key={service.id}>
                  <ServiceCard service={service} />
                </li>
              ))}
            </ul>
            <ButtonLink to={path('services')} variant="ghost" iconRight={<Icon name="arrow-right" />}>
              {t('home.servicesMore')}
            </ButtonLink>
          </div>
        </section>
      )}

      <TestimonialList items={testimonials} headingId="home-testimonials" />
      <VisitBlock />
    </>
  );
}
