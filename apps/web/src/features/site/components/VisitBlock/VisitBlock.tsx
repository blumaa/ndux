import { useTranslation } from 'react-i18next';
import { useSiteContent } from '@/api/content';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { Icon } from '@/components/Icon/Icon';
import { SectionTitle } from '@/components/SectionTitle/SectionTitle';
import { useLangPath, useLocalize } from '@/lib/i18n/useLang';
import { mapsHref, telHref } from '@/lib/contactLinks';
import styles from './VisitBlock.module.css';

/** Home closer: where, how to park, how to reach Nicole. */
export function VisitBlock() {
  const { t } = useTranslation();
  const path = useLangPath();
  const l = useLocalize();
  const { settings } = useSiteContent();
  const { address } = settings;

  return (
    <section aria-labelledby="home-visit" className={styles.visit}>
      <SectionTitle id="home-visit">{t('home.visitTitle')}</SectionTitle>
      <div className={styles.cols}>
        <address className={styles.address}>
          <Icon name="map-pin" />
          <span>
            {address.street}, {address.suite}
            <br />
            {address.city}, {address.region} {address.postal}
          </span>
        </address>
        {settings.parkingNote && <p className={styles.note}>{l(settings.parkingNote)}</p>}
        {settings.languageNote && <p className={styles.note}>{l(settings.languageNote)}</p>}
      </div>
      <div className={styles.actions}>
        <ButtonLink href={mapsHref(address)} external variant="secondary" shape="pill">
          {t('contact.directions')}
        </ButtonLink>
        <ButtonLink href={telHref(settings.phone)} variant="ghost" shape="pill" iconLeft={<Icon name="phone" />}>
          {settings.phone}
        </ButtonLink>
        <ButtonLink to={path('contact')} variant="ghost" shape="pill" iconLeft={<Icon name="mail" />}>
          {t('nav.contact')}
        </ButtonLink>
      </div>
    </section>
  );
}
