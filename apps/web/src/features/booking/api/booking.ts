import * as z from 'zod/mini';
import { env } from '@/lib/env';
import { ApiError, callFunction, rpc } from '@/lib/rest';
import type { Slot } from '../lib/time';

// Anon booking API. Reads + token actions = RPCs (booking_rpcs.sql). Create = `book` Edge Function
// (Turnstile + IP rate limit, then book_slot with service role). Demo mode swaps in ./demo (no backend).

const localized = z.object({ en: z.string(), es: z.optional(z.string()) });

const slotRows = z.pipe(
  z.array(z.object({ slot_start: z.string(), slot_end: z.string() })),
  z.transform((rows): Slot[] => rows.map((r) => ({ start: r.slot_start, end: r.slot_end }))),
);

const infoSchema = z.pipe(
  z.object({
    timezone: z.string(),
    horizon_days: z.number(),
    min_notice_minutes: z.number(),
    cancel_cutoff_minutes: z.number(),
    policy: z.nullable(localized),
    booking_enabled: z.boolean(),
  }),
  z.transform((i) => ({
    timeZone: i.timezone,
    horizonDays: i.horizon_days,
    minNoticeMinutes: i.min_notice_minutes,
    cancelCutoffMinutes: i.cancel_cutoff_minutes,
    policy: i.policy,
    enabled: i.booking_enabled,
  })),
);
export type BookingInfo = z.output<typeof infoSchema>;

const bookedSchema = z.pipe(
  z.object({ booking_id: z.string(), manage_token: z.string() }),
  z.transform((b) => ({ bookingId: b.booking_id, manageToken: b.manage_token })),
);
export type Booked = z.output<typeof bookedSchema>;

const managedSchema = z.pipe(
  z.array(
    z.object({
      service_id: z.string(),
      service_name: localized,
      starts_at: z.string(),
      ends_at: z.string(),
      status: z.enum(['confirmed', 'cancelled', 'completed', 'no_show']),
      client_name: z.string(),
      can_cancel: z.boolean(),
    }),
  ),
  z.transform((rows) =>
    rows.map((r) => ({
      serviceId: r.service_id,
      serviceName: r.service_name,
      start: r.starts_at,
      end: r.ends_at,
      status: r.status,
      clientName: r.client_name,
      canCancel: r.can_cancel,
    })),
  ),
);
export type ManagedBooking = z.output<typeof managedSchema>[number];

export interface BookInput {
  serviceId: string;
  start: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  firstVisit: boolean;
  /** Honeypot. */
  website: string;
  turnstileToken: string;
}

const demo = () => import('./demo');

export async function getSlots(serviceId: string, from: string, to: string, signal?: AbortSignal): Promise<Slot[]> {
  if (env.demo) return (await demo()).demoSlots(serviceId, from, to);
  return rpc('get_slots', { p_service: serviceId, p_from: from, p_to: to }, slotRows, signal);
}

export async function getNextSlot(serviceId: string, signal?: AbortSignal): Promise<string | null> {
  if (env.demo) return (await demo()).demoNextSlot(serviceId);
  return rpc('next_slot', { p_service: serviceId }, z.nullable(z.string()), signal);
}

export async function getBookingInfo(signal?: AbortSignal): Promise<BookingInfo> {
  if (env.demo) return infoSchema.parse((await demo()).DEMO_INFO);
  return rpc('get_booking_info', {}, infoSchema, signal);
}

export async function book(input: BookInput): Promise<Booked> {
  if (env.demo) return bookedSchema.parse(await (await demo()).demoBook(input));
  return callFunction(
    'book',
    {
      service_id: input.serviceId,
      start: input.start,
      name: input.name,
      email: input.email,
      phone: input.phone,
      notes: input.notes,
      first_visit: input.firstVisit,
      website: input.website,
      turnstile_token: input.turnstileToken,
    },
    bookedSchema,
  );
}

export async function getManagedBooking(token: string, signal?: AbortSignal): Promise<ManagedBooking> {
  const rows = env.demo
    ? managedSchema.parse((await demo()).demoGetBooking(token))
    : await rpc('get_booking_by_token', { p_token: token }, managedSchema, signal);
  const row = rows[0];
  // SQL raises not_found for unknown tokens; no row = booking's service gone. Same meaning for the client.
  if (!row) throw new ApiError('not_found', 404);
  return row;
}

export async function cancelBooking(token: string): Promise<null> {
  if (env.demo) return (await demo()).demoCancel(token);
  return rpc('cancel_by_token', { p_token: token }, z.null());
}

export async function rescheduleBooking(token: string, start: string): Promise<null> {
  if (env.demo) return (await demo()).demoReschedule(token, start);
  return rpc('reschedule_by_token', { p_token: token, p_start: start }, z.null());
}
