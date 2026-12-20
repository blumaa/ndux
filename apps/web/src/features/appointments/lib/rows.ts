import type { Localized } from '@/lib/localize';
import { parseRange } from './range';
import type { Appointment, Block, Busy, Client, Source, Status } from './types';

// DB row shapes (snake_case) to domain types. SSOT for column names the admin calendar reads.

export const BOOKING_COLUMNS =
  'id,service_id,during,status,source,client_name,client_email,client_phone,notes,first_visit,needs_review,client_key,services(name)';

export interface BookingRow {
  id: string;
  service_id: string;
  during: string;
  status: string;
  source: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  notes: string;
  first_visit: boolean;
  needs_review: boolean;
  client_key: string;
  services: { name: Localized } | null;
}

export function toAppointment(r: BookingRow): Appointment {
  return {
    id: r.id,
    serviceId: r.service_id,
    serviceName: r.services?.name ?? null,
    ...parseRange(r.during),
    status: r.status as Status,
    source: r.source as Source,
    name: r.client_name,
    email: r.client_email,
    phone: r.client_phone,
    notes: r.notes,
    firstVisit: r.first_visit,
    needsReview: r.needs_review,
    clientKey: r.client_key,
  };
}

export const toBusy = (r: { id: string; during: string }): Busy => ({ id: r.id, ...parseRange(r.during) });

export const toBlock = (r: { id: string; during: string; note: string }): Block => ({
  id: r.id,
  ...parseRange(r.during),
  note: r.note,
});

export interface ClientRow {
  client_key: string;
  name: string;
  email: string;
  phone: string;
  bookings: number;
  visits: number;
  no_shows: number;
  last_visit: string | null;
  next_visit: string | null;
  note: string | null;
}

export const toClient = (r: ClientRow): Client => ({
  key: r.client_key,
  name: r.name,
  email: r.email,
  phone: r.phone,
  bookings: r.bookings,
  visits: r.visits,
  noShows: r.no_shows,
  lastVisit: r.last_visit,
  nextVisit: r.next_visit,
  note: r.note ?? '',
});
