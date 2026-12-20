import { TZDate } from '@date-fns/tz';
import type { Lang } from './i18n/lang';

export const LOCALE: Record<Lang, string> = { en: 'en-US', es: 'es-US' };

const pad = (n: number) => String(n).padStart(2, '0');
const WALL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** ISO instant → "March 1, 2026" / "1 de marzo de 2026" in the business time zone. */
export function formatDate(iso: string, lang: Lang, timeZone = 'America/Chicago'): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: 'long', timeZone }).format(new Date(iso));
}

/** Full date + time for summaries: "Wednesday, March 3, 2027 at 10:00 AM". */
export function formatWhen(instant: string, lang: Lang, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: 'full', timeStyle: 'short', timeZone }).format(new Date(instant));
}

/** Instant → `datetime-local` value as wall clock in `timeZone` (not the viewer's zone). */
export function toWallInput(instant: string, timeZone: string): string {
  const d = new TZDate(instant, timeZone);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `datetime-local` value read as wall clock in `timeZone` → ISO instant. Null when blank or malformed. */
export function fromWallInput(value: string, timeZone: string): string | null {
  const m = WALL.exec(value);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number];
  return new Date(new TZDate(y, mo - 1, d, h, mi, timeZone).getTime()).toISOString();
}
