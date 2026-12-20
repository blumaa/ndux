import { vi } from 'vitest';

// Monday 2027-03-01 09:00 CST. Booking tests fake only Date (timers stay real for user-event).
export const NOW = new Date('2027-03-01T15:00:00Z');

export const INFO = {
  timezone: 'America/Chicago',
  horizon_days: 60,
  min_notice_minutes: 1440,
  cancel_cutoff_minutes: 1440,
  policy: { en: 'Cancel 24 hours ahead.', es: 'Cancele con 24 horas.' },
  booking_enabled: true,
};

// Tue 2 Mar 10:00 + 11:00 CST, Wed 3 Mar 14:00 CST.
export const SLOTS = [
  { slot_start: '2027-03-02T16:00:00Z', slot_end: '2027-03-02T17:00:00Z' },
  { slot_start: '2027-03-02T17:00:00Z', slot_end: '2027-03-02T18:00:00Z' },
  { slot_start: '2027-03-03T20:00:00Z', slot_end: '2027-03-03T21:00:00Z' },
];

type Handler = (body: Record<string, unknown>) => Response;

/** Routes booking RPCs + `book` function by URL. Overrides win. Returns the mock for call checks. */
export function stubBookingFetch(overrides: Record<string, Handler> = {}) {
  const handlers: Record<string, Handler> = {
    'rpc/get_booking_info': () => Response.json(INFO),
    'rpc/get_slots': () => Response.json(SLOTS),
    'rpc/next_slot': () => Response.json(SLOTS[0]?.slot_start),
    'functions/v1/book': () => Response.json({ booking_id: 'b-1', manage_token: 'tok-123' }),
    ...overrides,
  };
  const mock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const key = Object.keys(handlers).find((k) => url.includes(k));
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    return key ? (handlers[key] as Handler)(body) : Response.json({ message: 'not stubbed' }, { status: 404 });
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

export function bodyOf(mock: ReturnType<typeof stubBookingFetch>, path: string): Record<string, unknown> {
  const call = mock.mock.calls.find(([u]) => String(u).includes(path));
  if (!call) throw new Error(`no call to ${path}`);
  return JSON.parse(String((call[1] as RequestInit).body)) as Record<string, unknown>;
}
