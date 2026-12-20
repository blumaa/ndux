import { useTranslation } from 'react-i18next';
import type { Service } from '@/api/content';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { Icon } from '@/components/Icon/Icon';
import { MediaImage } from '@/components/MediaImage/MediaImage';
import { RichText } from '@/components/RichText/RichText';
import { useLang, useLangPath, useLocalize } from '@/lib/i18n/useLang';
import { formatPrice } from '@/lib/money';
import styles from './ServiceDetail.module.css';

/** One service, anchored by slug so home cards and the booking flow can deep-link. */
export function ServiceDetail({ service }: { service: Service }) {
  const { t } = useTranslation();
  const lang = useLang();
  const path = useLangPath();
  const l = useLocalize();
  const headingId = `service-${service.slug}`;
  const meta = Boolean(service.durationMinutes || service.priceCents);

  return (
    <article id={service.slug} aria-labelledby={headingId} className={styles.service}>
      <div className={styles.text}>
        <h2 id={headingId} className={styles.name}>{l(service.name)}</h2>
        {service.summary && <p className={styles.summary}>{l(service.summary)}</p>}
        {meta && (
          <p className={styles.meta}>
            {service.durationMinutes ? (
              <span>
                <Icon name="clock" /> {t('services.minutes', { count: service.durationMinutes })}
              </span>
            ) : null}
            {service.priceCents ? <span>{formatPrice(service.priceCents, lang)}</span> : null}
          </p>
        )}
        {service.body && <RichText html={l(service.body)} />}
        {service.bookable && (
          <div>
            <ButtonLink
              to={path(`book?service=${service.slug}`)}
              variant="primary"
              shape="pill"
              iconLeft={<Icon name="calendar" />}
            >
              {t('services.bookThis')}
            </ButtonLink>
          </div>
        )}
      </div>
      {service.imagePath && (
        <MediaImage path={service.imagePath} alt="" ratio="square" sizes="(width >= 1024px) 20rem, 100vw" className={styles.image} />
      )}
    </article>
  );
}
