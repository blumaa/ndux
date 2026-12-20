import { useTranslation } from 'react-i18next';
import { useSiteContent } from '@/api/content';
import { Icon } from '@/components/Icon/Icon';
import { RichText } from '@/components/RichText/RichText';
import { mapsHref, telHref } from '@/lib/contactLinks';
import { useLocalize } from '@/lib/i18n/useLang';
import styles from './ContactInfo.module.css';

export function ContactInfo() {
  const { t } = useTranslation();
  const l = useLocalize();
  const { settings } = useSiteContent();
  const { address } = settings;

  return (
    <div className={styles.info}>
      <dl className={styles.facts}>
        <div>
          <dt>{t('contact.callOrText')}</dt>
          <dd><a href={telHref(settings.phone)}><Icon name="phone" /> {settings.phone}</a></dd>
        </div>
        <div>
          <dt>{t('contact.email')}</dt>
          <dd><a href={`mailto:${settings.email}`}><Icon name="mail" /> {settings.email}</a></dd>
        </div>
        <div>
          <dt>{t('contact.address')}</dt>
          <dd>
            <address className={styles.address}>
              {address.street}, {address.suite}
              <br />
              {address.city}, {address.region} {address.postal}
            </address>
            <a href={mapsHref(address)} target="_blank" rel="noopener noreferrer">
              <Icon name="map-pin" /> {t('contact.directions')}
            </a>
          </dd>
        </div>
      </dl>
      {settings.languageNote && <p className={styles.lang}>{l(settings.languageNote)}</p>}
      {settings.parkingNote && (
        <section aria-labelledby="parking-title">
          <h3 id="parking-title" className={styles.heading}>{t('contact.parking')}</h3>
          <p className={styles.note}>{l(settings.parkingNote)}</p>
        </section>
      )}
      {settings.accessibilityNote && (
        <section aria-labelledby="access-title">
          <h3 id="access-title" className={styles.heading}>{t('contact.accessibility')}</h3>
          <RichText html={l(settings.accessibilityNote)} className={styles.note} />
        </section>
      )}
    </div>
  );
}
