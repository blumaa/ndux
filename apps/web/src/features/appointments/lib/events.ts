import type { EventInput } from '@fullcalendar/react';
import type { Lang } from '@/lib/i18n/lang';
import { localize } from '@/lib/localize';
import type { Feed, Status } from './types';

/** CSS Module class per event state: keeps colors in CSS, out of TS. */
export type EventClasses = Record<Status | 'review' | 'block' | 'busy', string>;

interface Options {
  lang: Lang;
  labels: { busy: string; timeOff: string };
  classes: EventClasses;
}

export type EventKind = 'booking' | 'block';

const join = (...parts: string[]) => parts.filter(Boolean).join(' · ');

/** Feed to FullCalendar events. Only confirmed bookings move: past states are history. Cancelled stay off the grid. */
export function toEvents({ appointments, busy, blocks }: Feed, { lang, labels, classes }: Options): EventInput[] {
  return [
    ...appointments
      .filter((a) => a.status !== 'cancelled')
      .map((a) => ({
        id: `b:${a.id}`,
        title: join(a.name, localize(a.serviceName, lang)),
        start: a.start,
        end: a.end,
        editable: a.status === 'confirmed',
        classNames: a.needsReview ? [classes[a.status], classes.review] : [classes[a.status]],
        extendedProps: { kind: 'booking' satisfies EventKind, id: a.id },
      })),
    ...busy.map((b) => ({
      id: `x:${b.id}`,
      title: labels.busy,
      start: b.start,
      end: b.end,
      display: 'background',
      classNames: [classes.busy],
    })),
    ...blocks.map((b) => ({
      id: `t:${b.id}`,
      title: join(labels.timeOff, b.note),
      start: b.start,
      end: b.end,
      editable: false,
      classNames: [classes.block],
      extendedProps: { kind: 'block' satisfies EventKind, id: b.id },
    })),
  ];
}
