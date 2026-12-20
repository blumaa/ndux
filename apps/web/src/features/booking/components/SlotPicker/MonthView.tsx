import { DayPicker } from '@daypicker/react';
import { es } from '@daypicker/react/locale/es';
import '@daypicker/react/style.css';
import { useLang } from '@/lib/i18n/useLang';
import { dayKey, fromDayKey } from '../../lib/time';
import styles from './SlotPicker.module.css';

interface Props {
  timeZone: string;
  weekStartsOn: 0 | 1;
  /** Any day in the shown month. */
  cursor: string;
  first: string;
  last: string;
  selected: string | null;
  available: ReadonlyMap<string, unknown>;
  onCursor: (day: string) => void;
  onDay: (day: string) => void;
}

/** react-day-picker month grid (APG grid keyboard model built in). Days without open times are disabled. */
export function MonthView({ timeZone, weekStartsOn, cursor, first, last, selected, available, onCursor, onDay }: Props) {
  const lang = useLang();
  const key = (d: Date) => dayKey(d, timeZone);
  return (
    <DayPicker
      mode="single"
      className={styles.month}
      timeZone={timeZone}
      locale={lang === 'es' ? es : undefined}
      weekStartsOn={weekStartsOn}
      month={fromDayKey(cursor, timeZone)}
      onMonthChange={(m) => onCursor(key(m))}
      startMonth={fromDayKey(first, timeZone)}
      endMonth={fromDayKey(last, timeZone)}
      selected={selected ? fromDayKey(selected, timeZone) : undefined}
      onSelect={(d) => d && onDay(key(d))}
      disabled={(d) => !available.has(key(d))}
      modifiers={{ open: (d) => available.has(key(d)) }}
      modifiersClassNames={{ open: styles.open as string }}
    />
  );
}
