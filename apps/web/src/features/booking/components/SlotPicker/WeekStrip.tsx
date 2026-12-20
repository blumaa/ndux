import { Button } from '@mond-design-system/react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon/Icon';
import { useLang } from '@/lib/i18n/useLang';
import { addDays, formatDayLabel } from '../../lib/time';
import styles from './SlotPicker.module.css';

interface Props {
  days: readonly string[];
  first: string;
  last: string;
  selected: string | null;
  available: ReadonlyMap<string, readonly unknown[]>;
  onCursor: (day: string) => void;
  onDay: (day: string) => void;
}

/** 7-column strip, one week. Each day shows how many times are open. */
export function WeekStrip({ days, first, last, selected, available, onCursor, onDay }: Props) {
  const { t } = useTranslation();
  const lang = useLang();
  const start = days[0] as string;
  const end = days[6] as string;
  return (
    <div className={styles.week}>
      <div className={styles.weekNav}>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={t('booking.picker.prevWeek')}
          disabled={start <= first}
          onClick={() => onCursor(addDays(start, -7))}
        >
          <Icon name="chevron-left" />
        </Button>
        <p className={styles.weekLabel}>
          {formatDayLabel(start, lang, { weekday: undefined, month: 'short' })} – {formatDayLabel(end, lang, { weekday: undefined, month: 'short' })}
        </p>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={t('booking.picker.nextWeek')}
          disabled={end >= last}
          onClick={() => onCursor(addDays(start, 7))}
        >
          <Icon name="chevron-right" />
        </Button>
      </div>
      <ul className={styles.weekDays}>
        {days.map((d) => {
          const count = available.get(d)?.length ?? 0;
          return (
            <li key={d}>
              <button
                type="button"
                className={styles.weekDay}
                aria-pressed={d === selected}
                disabled={count === 0}
                aria-label={`${formatDayLabel(d, lang)}: ${t('booking.picker.openCount', { count })}`}
                onClick={() => onDay(d)}
              >
                <span className={styles.weekDayName}>{formatDayLabel(d, lang, { weekday: 'short', month: undefined, day: undefined })}</span>
                <span className={styles.weekDayNum}>{Number(d.slice(8))}</span>
                <span className={styles.weekDayCount} aria-hidden="true">
                  {count ? t('booking.picker.openCount', { count }) : '–'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
