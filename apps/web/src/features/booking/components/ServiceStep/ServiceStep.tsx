import { useTranslation } from 'react-i18next';
import type { Service } from '@/api/content';
import { useLang, useLocalize } from '@/lib/i18n/useLang';
import { formatPrice } from '@/lib/money';
import styles from './ServiceStep.module.css';

interface Props {
  services: readonly Service[];
  value: string | null;
  onChange: (serviceId: string) => void;
}

/** One card per online-bookable service. Choosing one moves on to the time step. */
export function ServiceStep({ services, value, onChange }: Props) {
  const { t } = useTranslation();
  const lang = useLang();
  const l = useLocalize();
  return (
    <ul className={styles.list}>
      {services.map((s) => {
        const meta = [
          s.durationMinutes ? t('services.minutes', { count: s.durationMinutes }) : '',
          s.priceCents ? formatPrice(s.priceCents, lang) : '',
        ].filter(Boolean);
        return (
          <li key={s.id}>
            <button
              type="button"
              className={styles.card}
              aria-pressed={s.id === value}
              aria-labelledby={`svc-${s.id}`}
              aria-describedby={`svc-${s.id}-more`}
              onClick={() => onChange(s.id)}
            >
              <span id={`svc-${s.id}`} className={styles.name}>
                {l(s.name)}
              </span>
              <span id={`svc-${s.id}-more`} className={styles.more}>
                {s.summary && <span className={styles.summary}>{l(s.summary)}</span>}
                {meta.length > 0 && <span className={styles.meta}>{meta.join(' · ')}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
