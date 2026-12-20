import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { Service } from '@/api/content';
import { Icon } from '@/components/Icon/Icon';
import { useLangPath, useLocalize } from '@/lib/i18n/useLang';
import styles from './ServiceCard.module.css';

/** Teaser card: whole card is one link to the service's anchor on the services page. */
export function ServiceCard({ service }: { service: Service }) {
  const { t } = useTranslation();
  const path = useLangPath();
  const l = useLocalize();

  return (
    <RouterLink to={path(`services#${service.slug}`)} className={styles.card}>
      <h3 className={styles.name}>{l(service.name)}</h3>
      {service.summary && <p className={styles.summary}>{l(service.summary)}</p>}
      <span className={styles.footer}>
        <span className={styles.more}>
          {t('home.learnMore')} <Icon name="arrow-right" />
        </span>
      </span>
    </RouterLink>
  );
}
