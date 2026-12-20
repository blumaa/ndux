import type { ParseKeys } from 'i18next';
import { fromWallInput } from '@/lib/date';

type ErrorKey = Extract<ParseKeys, `admin.${string}`>;
export type Errors<K extends string> = Partial<Record<K, ErrorKey>>;
type Result<K extends string, T> = { ok: true; data: T } | { ok: false; errors: Errors<K> };

export interface AppointmentValues {
  serviceId: string;
  start: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
}

/** Wall-clock form values (practice zone) → RPC input with an ISO start. */
export function validateAppointment(v: AppointmentValues, timeZone: string): Result<'serviceId' | 'start' | 'name', AppointmentValues> {
  const errors: Errors<'serviceId' | 'start' | 'name'> = {};
  const start = fromWallInput(v.start, timeZone);
  if (!v.serviceId) errors.serviceId = 'admin.appt.pickService';
  if (!start) errors.start = 'admin.error.required';
  if (!v.name.trim()) errors.name = 'admin.error.required';
  if (!start || Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { ...v, start, name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), notes: v.notes.trim() } };
}

export interface BlockValues {
  start: string;
  end: string;
  note: string;
}

export function validateBlock(v: BlockValues, timeZone: string): Result<'start' | 'end', BlockValues> {
  const start = fromWallInput(v.start, timeZone);
  const end = fromWallInput(v.end, timeZone);
  const errors: Errors<'start' | 'end'> = {};
  if (!start) errors.start = 'admin.error.required';
  if (!end) errors.end = 'admin.error.required';
  else if (start && end <= start) errors.end = 'admin.appt.endBeforeStart';
  if (!start || !end || Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { start, end, note: v.note.trim() } };
}
