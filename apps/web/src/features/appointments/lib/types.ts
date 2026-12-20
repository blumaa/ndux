import type { Localized } from '@/lib/localize';
import type { Span } from './range';

export const STATUSES = ['confirmed', 'cancelled', 'completed', 'no_show'] as const;
export type Status = (typeof STATUSES)[number];
export type Source = 'web' | 'admin' | 'google';

export interface Appointment extends Span {
  id: string;
  serviceId: string;
  serviceName: Localized | null;
  status: Status;
  source: Source;
  name: string;
  email: string;
  phone: string;
  notes: string;
  firstVisit: boolean;
  needsReview: boolean;
  clientKey: string;
}

/** Foreign event in Nicole's calendar: time only, no details stored. */
export interface Busy extends Span {
  id: string;
}

/** Time off she blocked herself. */
export interface Block extends Span {
  id: string;
  note: string;
}

export interface Feed {
  appointments: Appointment[];
  busy: Busy[];
  blocks: Block[];
}

export interface Client {
  key: string;
  name: string;
  email: string;
  phone: string;
  bookings: number;
  visits: number;
  noShows: number;
  lastVisit: string | null;
  nextVisit: string | null;
  note: string;
}

export interface BookableService {
  id: string;
  name: Localized;
  durationMinutes: number;
}

export interface CalendarStatus {
  status: 'disconnected' | 'connected' | 'reauth_required';
  lastSyncedAt: string | null;
  pending: number;
  failing: number;
  needsReview: number;
}
