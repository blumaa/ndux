import { useTranslation } from 'react-i18next';
import { useLang } from '@/lib/i18n/useLang';
import { formatDayLabel, formatTime, type Slot } from '../../lib/time';
import styles from './SlotPicker.module.css';

interface Props {
  day: string;
  slots: readonly Slot[];
  timeZone: string;
  value: Slot | null;
  onChange: (slot: Slot) => void;
}

export function SlotList({ day, slots, timeZone, value, onChange }: Props) {
  const { t } = useTranslation();
  const lang = useLang();
  const heading = t('booking.picker.times', { day: formatDayLabel(day, lang) });
  return (
    <section aria-label={heading}>
      <h3 className={styles.timesTitle}>{heading}</h3>
      <ul className={styles.slots}>
        {slots.map((s) => (
          <li key={s.start}>
            <button type="button" className={styles.slot} aria-pressed={value?.start === s.start} onClick={() => onChange(s)}>
              {formatTime(s.start, lang, timeZone)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
