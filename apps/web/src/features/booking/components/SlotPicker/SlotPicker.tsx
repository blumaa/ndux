import { Button, SegmentedControl, Spinner } from '@mond-design-system/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLang } from '@/lib/i18n/useLang';
import { useNextSlot, useSlots } from '../../api/hooks';
import { formatWhen } from '@/lib/date';
import { addDays, dayKey, formatDayLabel, groupByDay, monthBounds, weekDays, type Slot } from '../../lib/time';
import { MonthView } from './MonthView';
import { SlotList } from './SlotList';
import { WeekStrip } from './WeekStrip';
import styles from './SlotPicker.module.css';

type View = 'month' | 'week';

interface Props {
  serviceId: string;
  timeZone: string;
  horizonDays: number;
  value: Slot | null;
  onChange: (slot: Slot) => void;
}

// Phones get the week strip first: a month grid of 44px cells is cramped there.
const narrow = () => typeof window !== 'undefined' && window.matchMedia?.('(width < 600px)').matches;

export function SlotPicker({ serviceId, timeZone, horizonDays, value, onChange }: Props) {
  const { t } = useTranslation();
  const lang = useLang();
  const weekStartsOn = lang === 'es' ? 1 : 0;
  const today = dayKey(new Date(), timeZone);
  const lastDay = addDays(today, horizonDays);
  const initial = value ? dayKey(value.start, timeZone) : null;

  const [view, setView] = useState<View>(() => (narrow() ? 'week' : 'month'));
  const [cursor, setCursor] = useState(initial ?? today);
  const [day, setDay] = useState<string | null>(initial);

  const week = weekDays(cursor, weekStartsOn);
  const range = view === 'month' ? monthBounds(cursor) : { from: week[0] as string, to: week[6] as string };
  const slots = useSlots(serviceId, range.from, range.to);
  const next = useNextSlot(serviceId);
  const byDay = groupByDay(slots.data ?? [], timeZone);

  // Picked day gone (taken meanwhile, or other range): fall back to first open day in view.
  const activeDay = day && byDay.has(day) ? day : (byDay.keys().next().value ?? null);
  const daySlots = activeDay ? (byDay.get(activeDay) ?? []) : [];

  const pickDay = (d: string) => {
    setDay(d);
    setCursor(d);
  };
  const changeView = (v: View) => {
    setView(v);
    if (activeDay) setCursor(activeDay);
  };

  return (
    <div className={styles.picker}>
      <div className={styles.toolbar}>
        <SegmentedControl<View>
          label={t('booking.picker.viewLabel')}
          options={[
            { value: 'month', label: t('booking.picker.month') },
            { value: 'week', label: t('booking.picker.week') },
          ]}
          value={view}
          onChange={changeView}
          size="sm"
        />
        {next.data && (
          <Button variant="secondary" size="sm" shape="pill" onClick={() => pickDay(dayKey(next.data as string, timeZone))}>
            {t('booking.picker.nextAvailable', { when: formatDayLabel(dayKey(next.data, timeZone), lang, { weekday: 'short', month: 'short' }) })}
          </Button>
        )}
      </div>
      {next.data === null && <p className={styles.note}>{t('booking.picker.noneSoon', { days: horizonDays })}</p>}
      <p className={styles.zone}>{t('booking.picker.zone')}</p>

      <div className={styles.layout}>
        {view === 'month' ? (
          <MonthView
            timeZone={timeZone}
            weekStartsOn={weekStartsOn}
            cursor={cursor}
            first={today}
            last={lastDay}
            selected={activeDay}
            available={byDay}
            onCursor={setCursor}
            onDay={pickDay}
          />
        ) : (
          <WeekStrip
            days={week}
            first={today}
            last={lastDay}
            selected={activeDay}
            available={byDay}
            onCursor={(d) => setCursor(d)}
            onDay={pickDay}
          />
        )}

        <div className={styles.times}>
          {slots.isPending ? (
            <Spinner label={t('a11y.loading')} />
          ) : slots.isError ? (
            <p role="alert" className={styles.error}>
              {t('booking.picker.loadFailed')}{' '}
              <Button variant="ghost" size="sm" onClick={() => void slots.refetch()}>
                {t('booking.retry')}
              </Button>
            </p>
          ) : activeDay ? (
            <SlotList day={activeDay} slots={daySlots} timeZone={timeZone} value={value} onChange={onChange} />
          ) : (
            <p className={styles.note}>{t('booking.picker.noneInView')}</p>
          )}
        </div>
      </div>

      <p aria-live="polite" className={styles.live}>
        {value ? t('booking.picker.selected', { when: formatWhen(value.start, lang, timeZone) }) : ''}
      </p>
    </div>
  );
}
