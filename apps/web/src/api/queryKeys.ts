// SSOT for cache keys: an invalidation and the query it clears cannot drift apart.
export const queryKeys = {
  siteContent: ['site-content'] as const,
  slotsFor: (serviceId: string) => ['slots', serviceId] as const,
  slots: (serviceId: string, from: string, to: string) => ['slots', serviceId, from, to] as const,
  nextSlot: (serviceId: string) => ['slots', serviceId, 'next'] as const,
  bookingInfo: ['booking-info'] as const,
  booking: (token: string) => ['booking', token] as const,
  session: ['session'] as const,
  admin: {
    all: ['admin'] as const,
    table: (table: string) => ['admin', 'table', table] as const,
    media: ['admin', 'media'] as const,
    inbox: ['admin', 'inbox'] as const,
    // Booking mutations invalidate the whole prefix: feed, detail and history all read bookings.
    appointments: ['admin', 'appointments'] as const,
    feed: (from: string, to: string) => ['admin', 'appointments', 'feed', from, to] as const,
    appointment: (id: string) => ['admin', 'appointments', 'one', id] as const,
    history: (clientKey: string) => ['admin', 'appointments', 'history', clientKey] as const,
    bookableServices: ['admin', 'bookable-services'] as const,
    bookingZone: ['admin', 'booking-zone'] as const,
    clients: ['admin', 'clients'] as const,
    calendar: ['admin', 'calendar'] as const,
  },
};
