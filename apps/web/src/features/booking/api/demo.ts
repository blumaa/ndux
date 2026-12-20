import { TZDate } from '@date-fns/tz';
import raw from '@/api/__fixtures__/site-content.json';
import { ApiError } from '@/lib/rest';
import { addDays } from '../lib/time';
import type { BookInput } from './booking';

// `vite --mode demo` only (dynamic import): fake engine shaped like the SQL one so the flow can be clicked
// through before Supabase exists. Placeholder hours = seed (Tue-Fri 10-18, Sat 10-14). Bookings in localStorage.

const TZ = 'America/Chicago';
const HOURS: Record<number, [number, number]> = { 2: [10, 18], 3: [10, 18], 4: [10, 18], 5: [10, 18], 6: [10, 14] };
const STEP_MIN = 30;
const NOTICE_MS = 24 * 3600_000;
const HORIZON_DAYS = 60;
const STORE = 'wc-demo-bookings';

export const DEMO_INFO = {
  timezone: TZ,
  horizon_days: HORIZON_DAYS,
  min_notice_minutes: 1440,
  cancel_cutoff_minutes: 1440,
  policy: {
    en: 'Demo mode: nothing is saved to a server. Cancel or reschedule at least 24 hours ahead.',
    es: 'Modo demo: nada se guarda en un servidor. Cancele o reprograme con al menos 24 horas de anticipación.',
  },
  booking_enabled: true,
};

interface Stored {
  serviceId: string;
  start: string;
  end: string;
  name: string;
  status: 'confirmed' | 'cancelled';
}

const load = (): Record<string, Stored> => JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, Stored>;
const save = (all: Record<string, Stored>) => localStorage.setItem(STORE, JSON.stringify(all));

function duration(serviceId: string): number {
  return raw.services.find((s) => s.id === serviceId)?.duration_minutes ?? 0;
}

export function demoSlots(serviceId: string, from: string, to: string, ignore?: string) {
  const mins = duration(serviceId);
  if (!mins) return [];
  const now = Date.now();
  const taken = Object.entries(load())
    .filter(([token, b]) => b.status === 'confirmed' && token !== ignore)
    .map(([, b]) => [Date.parse(b.start), Date.parse(b.end)] as const);
  const out: { start: string; end: string }[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const [y, m, d] = day.split('-').map(Number) as [number, number, number];
    const hours = HOURS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    if (!hours) continue;
    for (let t = hours[0] * 60; t + mins <= hours[1] * 60; t += STEP_MIN) {
      const start = new TZDate(y, m - 1, d, Math.floor(t / 60), t % 60, TZ).getTime();
      const end = start + mins * 60_000;
      if (start < now + NOTICE_MS || start > now + HORIZON_DAYS * 86_400_000) continue;
      if (taken.some(([s, e]) => start < e && end > s)) continue;
      out.push({ start: new Date(start).toISOString(), end: new Date(end).toISOString() });
    }
  }
  return out;
}

export function demoNextSlot(serviceId: string): string | null {
  const today = new Date().toISOString().slice(0, 10);
  return demoSlots(serviceId, today, addDays(today, HORIZON_DAYS))[0]?.start ?? null;
}

function slotFor(serviceId: string, start: string, ignore?: string) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(start));
  const slot = demoSlots(serviceId, day, day, ignore).find((s) => Date.parse(s.start) === Date.parse(start));
  if (!slot) throw new ApiError('slot_taken', 409);
  return slot;
}

export async function demoBook(input: BookInput) {
  const slot = slotFor(input.serviceId, input.start);
  const token = crypto.randomUUID().replace(/-/g, '');
  save({ ...load(), [token]: { serviceId: input.serviceId, ...slot, name: input.name, status: 'confirmed' } });
  return { booking_id: crypto.randomUUID(), manage_token: token };
}

function find(token: string): Stored {
  const b = load()[token];
  if (!b) throw new ApiError('not_found', 400);
  return b;
}

const canChange = (b: Stored) => b.status === 'confirmed' && Date.parse(b.start) - Date.now() > NOTICE_MS;

export function demoGetBooking(token: string) {
  const b = find(token);
  const name = raw.services.find((s) => s.id === b.serviceId)?.name ?? { en: '' };
  return [
    {
      service_id: b.serviceId,
      service_name: name,
      starts_at: b.start,
      ends_at: b.end,
      status: b.status,
      client_name: b.name,
      can_cancel: canChange(b),
    },
  ];
}

function update(token: string, patch: Partial<Stored>): null {
  const b = find(token);
  if (b.status !== 'confirmed') throw new ApiError('not_cancellable', 400);
  if (!canChange(b)) throw new ApiError('too_late', 400);
  save({ ...load(), [token]: { ...b, ...patch } });
  return null;
}

export function demoCancel(token: string): null {
  return update(token, { status: 'cancelled' });
}

export function demoReschedule(token: string, start: string): null {
  const slot = slotFor(find(token).serviceId, start, token);
  return update(token, slot);
}
