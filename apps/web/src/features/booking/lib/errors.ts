import { ApiError } from '@/lib/rest';

// Codes from booking RPCs (booking_rpcs.sql contract) + `book` Edge Function + rest.ts transport.
const CODES = [
  'slot_taken',
  'slot_unavailable',
  'rate_limited',
  'captcha_failed',
  'invalid_input',
  'not_found',
  'not_cancellable',
  'too_late',
  'network',
] as const;
type Code = (typeof CODES)[number];
export type BookingErrorKey = `booking.error.${Code | 'generic'}`;

const isCode = (c: string): c is Code => (CODES as readonly string[]).includes(c);

export function bookingErrorKey(error: unknown): BookingErrorKey {
  return error instanceof ApiError && isCode(error.code) ? `booking.error.${error.code}` : 'booking.error.generic';
}

export function isSlotLost(error: unknown): boolean {
  return error instanceof ApiError && (error.code === 'slot_taken' || error.code === 'slot_unavailable');
}

/** Manage token lives in the URL fragment (#t=…): never sent to servers or logged. */
export function readToken(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, '')).get('t') || null;
}
