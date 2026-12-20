import FullCalendar, { type DatesSetInfo, type DateSelectInfo, type EventClickInfo, type EventDropInfo, type EventInput } from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import listPlugin from '@fullcalendar/react/list';
import esLocale from '@fullcalendar/react/locales/es';
import classicTheme from '@fullcalendar/react/themes/classic';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import type { Lang } from '@/lib/i18n/lang';
import type { EventClasses, EventKind } from '../../lib/events';
import type { Span } from '../../lib/range';
import styles from './AppointmentsCalendar.module.css';

/** Status classes for toEvents: CSS owns the colors. */
export const EVENT_CLASSES: EventClasses = {
  confirmed: styles.confirmed ?? '',
  completed: styles.completed ?? '',
  no_show: styles.no_show ?? '',
  cancelled: styles.cancelled ?? '',
  review: styles.review ?? '',
  block: styles.block ?? '',
  busy: styles.busy ?? '',
};

const PLUGINS = [classicTheme, dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin];
const LOCALES = [esLocale];

interface Props {
  events: EventInput[];
  timeZone: string;
  lang: Lang;
  onRange: (span: Span) => void;
  onSelect: (span: Span) => void;
  onOpen: (kind: EventKind, id: string) => void;
  /** Resolve on success; reject and the event snaps back. */
  onMove: (id: string, start: string) => Promise<unknown>;
}

const iso = (d: Date) => d.toISOString();

/** Admin calendar: day/week/month/list. Times shown in the practice zone, not the browser's. */
export function AppointmentsCalendar({ events, timeZone, lang, onRange, onSelect, onOpen, onMove }: Props) {
  const handleDrop = (info: EventDropInfo) => {
    const { kind, id } = info.event.extendedProps as { kind?: EventKind; id?: string };
    if (kind !== 'booking' || !id || !info.event.start) return info.revert();
    onMove(id, iso(info.event.start)).catch(() => info.revert());
  };

  const handleClick = (info: EventClickInfo) => {
    const { kind, id } = info.event.extendedProps as { kind?: EventKind; id?: string };
    if (kind && id) onOpen(kind, id);
  };

  return (
    <FullCalendar
      plugins={PLUGINS}
      locales={LOCALES}
      locale={lang}
      scopeClass={styles.scope}
      timeZone={timeZone}
      initialView="timeGridWeek"
      headerToolbar={{ start: 'prev,next today', center: 'title', end: 'timeGridDay,timeGridWeek,dayGridMonth,listWeek' }}
      height="auto"
      allDaySlot={false}
      slotMinTime="07:00"
      slotMaxTime="21:00"
      nowIndicator
      selectable
      selectMirror
      eventDurationEditable={false}
      events={events}
      datesSet={(info: DatesSetInfo) => onRange({ start: iso(info.start), end: iso(info.end) })}
      select={(info: DateSelectInfo) => onSelect({ start: iso(info.start), end: iso(info.end) })}
      eventClick={handleClick}
      eventDrop={handleDrop}
    />
  );
}
