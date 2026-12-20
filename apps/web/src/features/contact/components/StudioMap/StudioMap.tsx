import { useTranslation } from 'react-i18next';
import { useSiteContent } from '@/api/content';
import { Icon } from '@/components/Icon/Icon';
import { osmEmbedSrc, osmLargerHref } from '@/lib/contactLinks';
import styles from './StudioMap.module.css';

/** Studio pin on an OpenStreetMap embed. Renders nothing until admin sets the pin. */
export function StudioMap() {
  const { t } = useTranslation();
  const { settings } = useSiteContent();
  const { map, address } = settings;
  if (!map) return null;
  const place = `${address.street}, ${address.city}, ${address.region} ${address.postal}`;

  return (
    <figure className={styles.map}>
      <iframe
        className={styles.frame}
        title={t('contact.mapTitle', { place })}
        src={osmEmbedSrc(map)}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <figcaption className={styles.caption}>
        <a href={osmLargerHref(map)} target="_blank" rel="noopener noreferrer">
          <Icon name="map-pin" /> {t('contact.mapLarger')}
        </a>
      </figcaption>
    </figure>
  );
}
