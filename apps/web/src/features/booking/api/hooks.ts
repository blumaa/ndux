import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import {
  book,
  cancelBooking,
  getBookingInfo,
  getManagedBooking,
  getNextSlot,
  getSlots,
  rescheduleBooking,
} from './booking';

// Slots go stale fast (others book): short staleTime, refetch on focus so a returning tab is honest.
const SLOT_STALE = 30_000;

export function useBookingInfo() {
  return useQuery({ queryKey: queryKeys.bookingInfo, queryFn: ({ signal }) => getBookingInfo(signal), staleTime: 5 * 60_000 });
}

export function useSlots(serviceId: string, from: string, to: string) {
  return useQuery({
    queryKey: queryKeys.slots(serviceId, from, to),
    queryFn: ({ signal }) => getSlots(serviceId, from, to, signal),
    staleTime: SLOT_STALE,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  });
}

export function useNextSlot(serviceId: string) {
  return useQuery({
    queryKey: queryKeys.nextSlot(serviceId),
    queryFn: ({ signal }) => getNextSlot(serviceId, signal),
    staleTime: SLOT_STALE,
  });
}

/** After any write that changes availability: every slot query of that service is wrong now. */
function useRefreshSlots() {
  const client = useQueryClient();
  return (serviceId: string) => client.invalidateQueries({ queryKey: queryKeys.slotsFor(serviceId) });
}

export function useBook() {
  const refresh = useRefreshSlots();
  return useMutation({ mutationFn: book, onSettled: (_d, _e, input) => refresh(input.serviceId) });
}

export function useManagedBooking(token: string) {
  return useQuery({
    queryKey: queryKeys.booking(token),
    queryFn: ({ signal }) => getManagedBooking(token, signal),
    retry: false,
  });
}

export function useCancelBooking(token: string, serviceId: string) {
  const client = useQueryClient();
  const refresh = useRefreshSlots();
  return useMutation({
    mutationFn: () => cancelBooking(token),
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: queryKeys.booking(token) }), refresh(serviceId)]),
  });
}

export function useReschedule(token: string, serviceId: string) {
  const client = useQueryClient();
  const refresh = useRefreshSlots();
  return useMutation({
    mutationFn: (start: string) => rescheduleBooking(token, start),
    onSettled: () => Promise.all([client.invalidateQueries({ queryKey: queryKeys.booking(token) }), refresh(serviceId)]),
  });
}
