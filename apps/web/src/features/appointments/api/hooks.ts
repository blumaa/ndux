import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import type { Span } from '../lib/range';
import * as api from './appointments';

const k = queryKeys.admin;

export const useFeed = (span: Span | null) =>
  useQuery({
    queryKey: k.feed(span?.start ?? '', span?.end ?? ''),
    queryFn: () => api.listFeed(span as Span),
    enabled: span !== null,
    placeholderData: keepPreviousData,
  });

export const useAppointment = (id: string) => useQuery({ queryKey: k.appointment(id), queryFn: () => api.getAppointment(id) });

export const useHistory = (clientKey: string | undefined) =>
  useQuery({
    queryKey: k.history(clientKey ?? ''),
    queryFn: () => api.listHistory(clientKey as string),
    enabled: Boolean(clientKey),
  });

export const useBookableServices = () => useQuery({ queryKey: k.bookableServices, queryFn: api.listBookableServices });
export const useBookingZone = () => useQuery({ queryKey: k.bookingZone, queryFn: api.getBookingZone, staleTime: Infinity });
export const useClients = () => useQuery({ queryKey: k.clients, queryFn: api.listClients });
export const useCalendarStatus = () => useQuery({ queryKey: k.calendar, queryFn: api.getCalendarStatus });

/** Write then invalidate. No optimistic cache edits: server is the only truth (check:deterministic). */
function useWrite<A, R>(fn: (arg: A) => Promise<R>, keys: QueryKey[]) {
  const client = useQueryClient();
  return useMutation({
    // Forward the argument only: v5 passes a mutation context second, which API functions must not see.
    mutationFn: (arg: A) => fn(arg),
    onSuccess: () => Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey }))),
  });
}

// Booking writes touch client aggregates and the sync outbox count too.
const BOOKING_KEYS = [k.appointments, k.clients, k.calendar];

export const useCreateAppointment = () => useWrite(api.createAppointment, BOOKING_KEYS);
export const useMoveAppointment = () => useWrite(api.moveAppointment, BOOKING_KEYS);
export const useSetStatus = () => useWrite(api.setStatus, BOOKING_KEYS);
export const useClearReview = () => useWrite(api.clearReview, BOOKING_KEYS);
export const useAddBlock = () => useWrite(api.addBlock, [k.appointments]);
export const useRemoveBlock = () => useWrite(api.removeBlock, [k.appointments]);
export const useSaveClientNote = () => useWrite(api.saveClientNote, [k.clients]);
export const useStartCalendarConnect = () => useMutation({ mutationFn: () => api.startCalendarConnect() });
