import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { useSiteContent } from '@/api/content';
import { Icon } from '@/components/Icon/Icon';
import { RichText } from '@/components/RichText/RichText';
import { env } from '@/lib/env';
import { useLang, useLocalize } from '@/lib/i18n/useLang';
import { localBusinessJsonLd, serializeJsonLd } from '../../lib/jsonLd';
import { telHref, mapsHref } from '@/lib/contactLinks';
import styles from './SiteFooter.module.css';

export function SiteFooter() {
  const { t } = useTranslation();
  const lang = useLang();
  const l = useLocalize();
  const { settings } = useSiteContent();
  const { address } = settings;
  const jsonLd = localBusinessJsonLd(settings, env.siteUrl, `${env.siteUrl}/logo-640.jpg`);

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <img src="/logo-320.jpg" width={96} height={96} alt="" className={styles.logo} loading="lazy" />
          <p className={styles.name}>{settings.businessName}</p>
          <p className={styles.tagline}>{l(settings.footerTagline) || l(settings.tagline)}</p>
        </div>

        <section aria-labelledby="footer-contact">
          <h2 id="footer-contact" className={styles.heading}>{t('footer.contact')}</h2>
          <ul className={styles.list}>
            <li>
              <a href={telHref(settings.phone)}><Icon name="phone" /> {settings.phone}</a>
            </li>
            <li>
              <a href={`mailto:${settings.email}`}><Icon name="mail" /> {settings.email}</a>
            </li>
          </ul>
        </section>

        <section aria-labelledby="footer-visit">
          <h2 id="footer-visit" className={styles.heading}>{t('footer.visit')}</h2>
          <address className={styles.address}>
            <a href={mapsHref(address)} target="_blank" rel="noopener noreferrer">
              <Icon name="map-pin" />
              <span>
                {address.street}, {address.suite}
                <br />
                {address.city}, {address.region} {address.postal}
              </span>
            </a>
          </address>
        </section>

        <section aria-labelledby="footer-follow">
          <h2 id="footer-follow" className={styles.heading}>{t('footer.follow')}</h2>
          <ul className={styles.list}>
            {settings.facebookUrl && (
              <li>
                <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer">
                  {t('footer.facebook')} <Icon name="external-link" label={t('common.opensNewTab')} />
                </a>
              </li>
            )}
            {settings.reviewsUrl && (
              <li>
                <a href={settings.reviewsUrl} target="_blank" rel="noopener noreferrer">
                  {t('footer.reviews')} <Icon name="external-link" label={t('common.opensNewTab')} />
                </a>
              </li>
            )}
          </ul>
        </section>
      </div>

      <div className={styles.base}>
        {settings.credits && <RichText html={l(settings.credits)} className={styles.credits} />}
        <p className={styles.copy}>
          © {new Date().getFullYear()} {settings.businessName}. {t('footer.rights')}{' '}
          <RouterLink to="/admin" className={styles.admin}>{t('footer.admin')}</RouterLink>
        </p>
      </div>
      <script type="application/ld+json" lang={lang} dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
    </footer>
  );
}
