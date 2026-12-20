// Codes raised by admin booking RPCs (booking_rpcs.sql). supabase-js puts the raise text in error.message.
const CODES = ['slot_taken', 'not_found', 'invalid_input', 'forbidden'] as const;
type Code = (typeof CODES)[number];

const isCode = (c: string): c is Code => (CODES as readonly string[]).includes(c);

/** Message key for a known RPC refusal, else null (caller shows the raw message). */
export function apptErrorKey(error: unknown): `admin.appt.error.${Code}` | null {
  return error instanceof Error && isCode(error.message) ? `admin.appt.error.${error.message}` : null;
}
