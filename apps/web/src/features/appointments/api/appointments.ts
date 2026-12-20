import { getSupabase } from '@/lib/supabase';
import { toRange, type Span } from '../lib/range';
import {
  BOOKING_COLUMNS,
  toAppointment,
  toBlock,
  toBusy,
  toClient,
  type BookingRow,
  type ClientRow,
} from '../lib/rows';
import type { Appointment, BookableService, CalendarStatus, Client, Feed, Status } from '../lib/types';

// Admin booking API. Reads: RLS "admin all" tables. Writes to bookings: admin RPCs only
// (booking_rpcs.sql), so overlap + outbox rules live in one place. Errors carry the RPC code as message.

function check<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data as T;
}

export async function listFeed(span: Span): Promise<Feed> {
  const db = getSupabase();
  const range = toRange(span);
  const [bookings, busy, blocks] = await Promise.all([
    db.from('bookings').select(BOOKING_COLUMNS).overlaps('during', range).neq('status', 'cancelled'),
    db.from('external_busy').select('id,during').overlaps('during', range),
    db.from('time_off').select('id,during,note').overlaps('during', range),
  ]);
  return {
    appointments: check(bookings as { data: BookingRow[] | null; error: { message: string } | null }).map(toAppointment),
    busy: check(busy).map(toBusy),
    blocks: check(blocks).map(toBlock),
  };
}

export async function getAppointment(id: string): Promise<Appointment> {
  const res = await getSupabase().from('bookings').select(BOOKING_COLUMNS).eq('id', id).single();
  return toAppointment(check(res as { data: BookingRow | null; error: { message: string } | null }));
}

/** Every booking for one client (client_key = email, else phone, else name). Newest first. */
export async function listHistory(clientKey: string): Promise<Appointment[]> {
  const res = await getSupabase()
    .from('bookings')
    .select(BOOKING_COLUMNS)
    .eq('client_key', clientKey)
    .order('during', { ascending: false });
  return check(res as { data: BookingRow[] | null; error: { message: string } | null }).map(toAppointment);
}

/** Services with a length: admin may book any of them, online-bookable or not. */
export async function listBookableServices(): Promise<BookableService[]> {
  const res = await getSupabase()
    .from('services')
    .select('id,name,duration_minutes')
    .not('duration_minutes', 'is', null)
    .order('sort');
  return check(res).map((r) => ({ id: r.id, name: r.name, durationMinutes: r.duration_minutes }));
}

export async function getBookingZone(): Promise<string> {
  const res = await getSupabase().from('booking_settings').select('timezone').single();
  return check(res).timezone as string;
}

export interface NewAppointment {
  serviceId: string;
  start: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
}

export async function createAppointment(a: NewAppointment): Promise<string> {
  const res = await getSupabase().rpc('admin_create_booking', {
    p_service: a.serviceId,
    p_start: a.start,
    p_name: a.name,
    p_email: a.email,
    p_phone: a.phone,
    p_notes: a.notes,
  });
  const [row] = check(res as { data: { booking_id: string }[] | null; error: { message: string } | null });
  if (!row) throw new Error('not_found');
  return row.booking_id;
}

export async function moveAppointment({ id, start }: { id: string; start: string }): Promise<void> {
  check(await getSupabase().rpc('admin_move_booking', { p_id: id, p_start: start }));
}

export async function setStatus({ id, status }: { id: string; status: Status }): Promise<void> {
  check(await getSupabase().rpc('admin_set_booking_status', { p_id: id, p_status: status }));
}

export async function clearReview(id: string): Promise<void> {
  check(await getSupabase().rpc('admin_clear_review', { p_id: id }));
}

export async function addBlock({ note, ...span }: Span & { note: string }): Promise<void> {
  check(await getSupabase().from('time_off').insert({ during: toRange(span), note }).select().single());
}

export async function removeBlock(id: string): Promise<void> {
  check(await getSupabase().from('time_off').delete().eq('id', id).select().single());
}

export async function listClients(): Promise<Client[]> {
  const res = await getSupabase().rpc('admin_clients');
  return check(res as { data: ClientRow[] | null; error: { message: string } | null }).map(toClient);
}

export async function saveClientNote({ key, note }: { key: string; note: string }): Promise<void> {
  check(await getSupabase().from('client_notes').upsert({ client_key: key, note }).select().single());
}

const DISCONNECTED: CalendarStatus = { status: 'disconnected', lastSyncedAt: null, pending: 0, failing: 0, needsReview: 0 };

export async function getCalendarStatus(): Promise<CalendarStatus> {
  const res = await getSupabase().rpc('admin_calendar_status');
  const [row] = check(
    res as {
      data: { status: CalendarStatus['status']; last_synced_at: string | null; pending: number; failing: number; needs_review: number }[] | null;
      error: { message: string } | null;
    },
  );
  return row
    ? { status: row.status, lastSyncedAt: row.last_synced_at, pending: row.pending, failing: row.failing, needsReview: row.needs_review }
    : DISCONNECTED;
}

/** Google consent URL from the calendar-connect function (admin JWT attached by supabase-js). */
export async function startCalendarConnect(): Promise<string> {
  const { data, error } = await getSupabase().functions.invoke<{ url: string }>('calendar-connect', { method: 'POST' });
  if (error) throw new Error(error.message);
  if (!data?.url) throw new Error('calendar-connect returned no url');
  return data.url;
}
