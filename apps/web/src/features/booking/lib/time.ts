import { TZDate } from '@date-fns/tz';
import { LOCALE } from '@/lib/date';
import type { Lang } from '@/lib/i18n/lang';

// Day keys = 'YYYY-MM-DD' wall dates in the business zone. Instants = ISO strings (UTC).
// Day arithmetic runs on UTC midnights: calendar math, no zone, no DST drift.

export interface Slot {
  start: string;
  end: string;
}

/** Instant → its wall date in `timeZone`. */
export function dayKey(instant: string | Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(instant),
  );
}

const utc = (day: string) => new Date(`${day}T00:00:00Z`);
const key = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(day: string, n: number): string {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + n);
  return key(d);
}

/** 7 day keys of the week holding `day`. weekStartsOn 0 = Sunday, 1 = Monday. */
export function weekDays(day: string, weekStartsOn: 0 | 1): string[] {
  const back = (utc(day).getUTCDay() - weekStartsOn + 7) % 7;
  const first = addDays(day, -back);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

export function monthBounds(day: string): { from: string; to: string } {
  const d = utc(day);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  return { from: `${day.slice(0, 7)}-01`, to: key(last) };
}

export function groupByDay(slots: readonly Slot[], timeZone: string): Map<string, Slot[]> {
  const out = new Map<string, Slot[]>();
  for (const s of slots) {
    const k = dayKey(s.start, timeZone);
    const list = out.get(k);
    if (list) list.push(s);
    else out.set(k, [s]);
  }
  return out;
}

/** Midnight of `day` in `timeZone` (DayPicker `timeZone` mode works in TZDate). */
export function fromDayKey(day: string, timeZone: string): TZDate {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new TZDate(y, m - 1, d, timeZone);
}

export function formatTime(instant: string, lang: Lang, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(instant));
}

/** "Wednesday, March 3". Day keys carry no zone: format as UTC so the viewer's zone cannot shift the date. */
export function formatDayLabel(day: string, lang: Lang, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC', ...opts }).format(
    utc(day),
  );
}
