import { Button } from '@mond-design-system/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSiteContent } from '@/api/content';
import { Icon } from '@/components/Icon/Icon';
import { useLang } from '@/lib/i18n/useLang';
import { buildIcs, downloadIcs } from '../../lib/ics';
import { formatWhen } from '@/lib/date';
import type { Slot } from '../../lib/time';
import styles from './Confirmation.module.css';

interface Props {
  bookingId: string;
  manageToken: string;
  serviceName: string;
  slot: Slot;
  timeZone: string;
}

/** Done screen. The manage link is shown once: the token is never stored server-side in clear. */
export function Confirmation({ bookingId, manageToken, serviceName, slot, timeZone }: Props) {
  const { t } = useTranslation();
  const lang = useLang();
  const { settings } = useSiteContent();
  const [copied, setCopied] = useState(false);
  const manageUrl = `${window.location.origin}/${lang}/manage#t=${encodeURIComponent(manageToken)}`;
  const a = settings.address;
  const location = [a.street, a.suite, `${a.city}, ${a.region} ${a.postal}`].filter(Boolean).join(', ');

  function addToCalendar() {
    const ics = buildIcs({
      uid: `${bookingId}@wildcrocus`,
      start: slot.start,
      end: slot.end,
      summary: `${serviceName} · Wild Crocus`,
      location,
      description: `${t('booking.done.manageLabel')}: ${manageUrl}`,
    });
    downloadIcs('wild-crocus-appointment.ics', ics);
  }

  async function copy() {
    await navigator.clipboard.writeText(manageUrl);
    setCopied(true);
  }

  return (
    <div className={styles.done}>
      <p role="status" className={styles.status}>
        <Icon name="check" /> {t('booking.done.status')}
      </p>
      <dl className={styles.summary}>
        <dt>{t('booking.done.service')}</dt>
        <dd>{serviceName}</dd>
        <dt>{t('booking.done.when')}</dt>
        <dd>{formatWhen(slot.start, lang, timeZone)}</dd>
        <dt>{t('booking.done.where')}</dt>
        <dd>{location}</dd>
      </dl>
      <div className={styles.actions}>
        <Button variant="primary" shape="pill" iconLeft={<Icon name="calendar" />} onClick={addToCalendar}>
          {t('booking.done.addToCalendar')}
        </Button>
      </div>
      <section className={styles.manage} aria-labelledby="manage-link-title">
        <h3 id="manage-link-title" className={styles.manageTitle}>
          {t('booking.done.manageLabel')}
        </h3>
        <p className={styles.note}>{t('booking.done.bookmark')}</p>
        <div className={styles.linkRow}>
          <a href={manageUrl} className={styles.link}>
            {manageUrl}
          </a>
          <Button variant="secondary" size="sm" shape="pill" onClick={() => void copy()}>
            {copied ? t('booking.done.copied') : t('booking.done.copy')}
          </Button>
        </div>
      </section>
    </div>
  );
}
