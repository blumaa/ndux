/** A time span as UTC ISO instants. Half-open: [start, end). */
export interface Span {
  start: string;
  end: string;
}

const RANGE = /^[[(]"?([^",]+)"?,"?([^",]+)"?[\])]$/;

// Postgres text timestamps ("2026-12-21 15:00:00+00") are not ISO: T separator and ±HH:MM offset needed.
function toIso(pg: string): string {
  const iso = pg.trim().replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00');
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw new Error(`Bad timestamp: ${pg}`);
  return date.toISOString();
}

/** tstzrange text (PostgREST output) to a Span. Bounded ranges only: bookings and blocks always are. */
export function parseRange(text: string): Span {
  const m = RANGE.exec(text.trim());
  if (!m?.[1] || !m[2]) throw new Error(`Bad range: ${text}`);
  return { start: toIso(m[1]), end: toIso(m[2]) };
}

/** Span to a half-open tstzrange literal, for inserts and overlap filters. */
export function toRange({ start, end }: Span): string {
  return `[${start},${end})`;
}
