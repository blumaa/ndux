import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatWhen } from '@/lib/date';
import { useUiLang } from '@/lib/i18n/useLang';
import { localize } from '@/lib/localize';
import type { Appointment } from '../../lib/types';
import styles from './HistoryList.module.css';

/** Visits newest first, each linking to its detail page. */
export function HistoryList({ items, timeZone }: { items: Appointment[]; timeZone: string }) {
  const { t } = useTranslation();
  const lang = useUiLang();
  if (items.length === 0) return <p className={styles.empty}>{t('admin.appt.noHistory')}</p>;
  return (
    <ul aria-label={t('admin.appt.history')} className={styles.list}>
      {items.map((a) => (
        <li key={a.id} className={styles.item}>
          <Link to={`/admin/appointments/${a.id}`}>{formatWhen(a.start, lang, timeZone)}</Link>
          <span>{localize(a.serviceName, lang)}</span>
          <span className={styles.status}>{t(`admin.appt.statusName.${a.status}`)}</span>
        </li>
      ))}
    </ul>
  );
}
