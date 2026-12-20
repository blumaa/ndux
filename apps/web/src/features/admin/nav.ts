import { BOOKING_RESOURCES, RESOURCES } from './resources/configs';
import type { AdminKey } from './resources/types';

export interface NavItem {
  href: string;
  label: AdminKey;
}

export interface NavGroup {
  label: AdminKey;
  items: NavItem[];
}

/** Child tables (prices, sections) are reached from their list's parent picker too, but still get a nav entry. */
export const ADMIN_NAV: NavGroup[] = [
  {
    label: 'admin.groups.content',
    items: RESOURCES.map((r) => ({ href: `/admin/content/${r.id}`, label: r.title })),
  },
  {
    label: 'admin.groups.booking',
    items: [
      { href: '/admin/appointments', label: 'admin.resource.appointments' },
      { href: '/admin/clients', label: 'admin.resource.clients' },
      { href: '/admin/booking-settings', label: 'admin.resource.bookingSettings' },
      ...BOOKING_RESOURCES.map((r) => ({ href: `/admin/content/${r.id}`, label: r.title })),
    ],
  },
  {
    label: 'admin.groups.site',
    items: [
      { href: '/admin/settings', label: 'admin.resource.settings' },
      { href: '/admin/copy', label: 'admin.resource.copy' },
      { href: '/admin/media', label: 'admin.resource.media' },
      { href: '/admin/inbox', label: 'admin.resource.inbox' },
    ],
  },
];

/** Longest matching prefix wins, so /admin/content/faqs/3 lights up FAQs. */
export function activeHref(pathname: string, groups: readonly NavGroup[] = ADMIN_NAV): string | undefined {
  const hits = groups
    .flatMap((g) => g.items.map((i) => i.href))
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`));
  return hits.sort((a, b) => b.length - a.length)[0];
}
