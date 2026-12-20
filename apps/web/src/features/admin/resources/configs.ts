import { i18n } from '@/lib/i18n/config';
import type { Localized } from '@/lib/localize';
import type { FieldDef, ResourceConfig, Row } from './types';

const en = (value: unknown) => (value as Localized | null)?.en ?? '';

const image: FieldDef = { name: 'image_path', kind: 'image', label: 'admin.field.image' };

export const settings: ResourceConfig = {
  id: 'settings',
  table: 'site_settings',
  key: 'id',
  title: 'admin.resource.settings',
  summary: (r) => String(r.business_name ?? ''),
  sortable: false,
  singleton: { keyValue: 1 },
  fields: [
    { name: 'business_name', kind: 'text', label: 'admin.field.businessName', required: true },
    { name: 'tagline', kind: 'localized', label: 'admin.field.tagline' },
    { name: 'phone', kind: 'text', label: 'admin.field.phone', required: true },
    { name: 'email', kind: 'email', label: 'admin.field.email', required: true },
    { name: 'address_street', kind: 'text', label: 'admin.field.street' },
    { name: 'address_suite', kind: 'text', label: 'admin.field.suite' },
    { name: 'address_city', kind: 'text', label: 'admin.field.city' },
    { name: 'address_region', kind: 'text', label: 'admin.field.region' },
    { name: 'address_postal', kind: 'text', label: 'admin.field.postal' },
    { name: 'map_lat', kind: 'coordinate', label: 'admin.field.mapLat', hint: 'admin.field.mapHint' },
    { name: 'map_lng', kind: 'coordinate', label: 'admin.field.mapLng', hint: 'admin.field.mapHint' },
    { name: 'parking_note', kind: 'localizedLong', label: 'admin.field.parking' },
    { name: 'accessibility_note', kind: 'localizedLong', label: 'admin.field.accessibility' },
    { name: 'language_note', kind: 'localizedLong', label: 'admin.field.language' },
    { name: 'facebook_url', kind: 'url', label: 'admin.field.facebook' },
    { name: 'reviews_url', kind: 'url', label: 'admin.field.reviews' },
    { name: 'logo_path', kind: 'image', label: 'admin.field.logo' },
    { name: 'credits', kind: 'localizedLong', label: 'admin.field.credits' },
    { name: 'footer_tagline', kind: 'localized', label: 'admin.field.footerTagline' },
  ],
};

export const pages: ResourceConfig = {
  id: 'pages',
  table: 'pages',
  key: 'slug',
  title: 'admin.resource.pages',
  summary: (r) => en(r.title),
  sortable: true,
  defaults: { show_in_nav: true },
  fields: [
    { name: 'slug', kind: 'slug', label: 'admin.field.slug', hint: 'admin.field.slugHint', required: true },
    { name: 'title', kind: 'localized', label: 'admin.field.title', required: true },
    { name: 'nav_label', kind: 'localized', label: 'admin.field.navLabel', required: true },
    { name: 'show_in_nav', kind: 'boolean', label: 'admin.field.showInNav' },
    { name: 'description', kind: 'localizedLong', label: 'admin.field.description', hint: 'admin.field.descriptionHint', required: true },
    { name: 'hero_path', kind: 'image', label: 'admin.field.hero' },
    { name: 'hero_caption', kind: 'localized', label: 'admin.field.caption' },
  ],
};

export const sections: ResourceConfig = {
  id: 'sections',
  table: 'page_sections',
  key: 'id',
  title: 'admin.resource.sections',
  summary: (r) => en(r.heading) || en(r.body).replace(/<[^>]*>/g, '').slice(0, 80),
  sortable: true,
  parent: { column: 'page_slug', resource: 'pages' },
  defaults: { kind: 'text' },
  fields: [
    {
      name: 'kind',
      kind: 'select',
      label: 'admin.field.kind',
      options: [
        { value: 'text', label: 'admin.field.kindText' },
        { value: 'note', label: 'admin.field.kindNote' },
        { value: 'quote', label: 'admin.field.kindQuote' },
      ],
    },
    { name: 'heading', kind: 'localized', label: 'admin.field.heading' },
    { name: 'body', kind: 'localizedRich', label: 'admin.field.body', required: true },
    image,
    { name: 'caption', kind: 'localized', label: 'admin.field.caption' },
  ],
};

export const services: ResourceConfig = {
  id: 'services',
  table: 'services',
  key: 'id',
  title: 'admin.resource.services',
  summary: (r) => en(r.name),
  sortable: true,
  defaults: { active: true, featured: false, bookable: false, buffer_before_minutes: 0, buffer_after_minutes: 15 },
  fields: [
    { name: 'name', kind: 'localized', label: 'admin.field.name', required: true },
    { name: 'slug', kind: 'slug', label: 'admin.field.slug', hint: 'admin.field.slugHint', required: true },
    { name: 'active', kind: 'boolean', label: 'admin.field.active' },
    { name: 'featured', kind: 'boolean', label: 'admin.field.featured' },
    { name: 'summary', kind: 'localizedLong', label: 'admin.field.summary' },
    { name: 'body', kind: 'localizedRich', label: 'admin.field.body' },
    image,
    { name: 'bookable', kind: 'boolean', label: 'admin.field.bookable' },
    { name: 'duration_minutes', kind: 'number', label: 'admin.field.duration' },
    { name: 'price_cents', kind: 'money', label: 'admin.field.price' },
    { name: 'buffer_before_minutes', kind: 'number', label: 'admin.field.bufferBefore', required: true },
    { name: 'buffer_after_minutes', kind: 'number', label: 'admin.field.bufferAfter', required: true },
  ],
};

export const priceGroups: ResourceConfig = {
  id: 'priceGroups',
  table: 'price_groups',
  key: 'id',
  title: 'admin.resource.priceGroups',
  summary: (r) => en(r.name),
  sortable: true,
  fields: [
    { name: 'name', kind: 'localized', label: 'admin.field.name', required: true },
    { name: 'note', kind: 'localizedLong', label: 'admin.field.note' },
  ],
};

export const priceItems: ResourceConfig = {
  id: 'priceItems',
  table: 'price_items',
  key: 'id',
  title: 'admin.resource.priceItems',
  summary: (r) => `${en(r.label)} · $${((Number(r.price_cents) || 0) / 100).toFixed(2)}`,
  sortable: true,
  parent: { column: 'group_id', resource: 'priceGroups' },
  fields: [
    { name: 'label', kind: 'localized', label: 'admin.field.label', required: true },
    { name: 'price_cents', kind: 'money', label: 'admin.field.price', required: true },
    { name: 'note', kind: 'localized', label: 'admin.field.note' },
  ],
};

export const benefits: ResourceConfig = {
  id: 'benefits',
  table: 'benefit_groups',
  key: 'id',
  title: 'admin.resource.benefits',
  summary: (r) => en(r.name),
  sortable: true,
  fields: [
    { name: 'name', kind: 'localized', label: 'admin.field.name', required: true },
    { name: 'items', kind: 'localizedList', label: 'admin.field.items' },
  ],
};

export const testimonials: ResourceConfig = {
  id: 'testimonials',
  table: 'testimonials',
  key: 'id',
  title: 'admin.resource.testimonials',
  summary: (r) => `${String(r.author ?? '')}: ${en(r.quote).slice(0, 60)}`,
  sortable: true,
  fields: [
    { name: 'quote', kind: 'localizedLong', label: 'admin.field.quote', required: true },
    { name: 'author', kind: 'text', label: 'admin.field.author', required: true },
    { name: 'place', kind: 'text', label: 'admin.field.place' },
  ],
};

export const faqs: ResourceConfig = {
  id: 'faqs',
  table: 'faqs',
  key: 'id',
  title: 'admin.resource.faqs',
  summary: (r) => en(r.question),
  sortable: true,
  fields: [
    { name: 'question', kind: 'localized', label: 'admin.field.question', required: true },
    { name: 'answer', kind: 'localizedRich', label: 'admin.field.answer', required: true },
  ],
};

export const credentials: ResourceConfig = {
  id: 'credentials',
  table: 'credentials',
  key: 'id',
  title: 'admin.resource.credentials',
  summary: (r) => `${String(r.period ?? '')} ${en(r.title)}`.trim(),
  sortable: true,
  fields: [
    { name: 'period', kind: 'text', label: 'admin.field.period' },
    { name: 'title', kind: 'localized', label: 'admin.field.title', required: true },
    { name: 'url', kind: 'url', label: 'admin.field.link', hint: 'admin.field.linkHint' },
  ],
};

export const classes: ResourceConfig = {
  id: 'classes',
  table: 'classes',
  key: 'id',
  title: 'admin.resource.classes',
  summary: (r) => en(r.title),
  sortable: true,
  defaults: { active: true },
  fields: [
    { name: 'title', kind: 'localized', label: 'admin.field.title', required: true },
    { name: 'active', kind: 'boolean', label: 'admin.field.active' },
    { name: 'summary', kind: 'localizedLong', label: 'admin.field.summary' },
    { name: 'body', kind: 'localizedRich', label: 'admin.field.body', required: true },
  ],
};

export const posts: ResourceConfig = {
  id: 'posts',
  table: 'posts',
  key: 'id',
  title: 'admin.resource.posts',
  summary: (r) => en(r.title),
  sortable: false,
  orderBy: { column: 'published_at', ascending: false },
  fields: [
    { name: 'title', kind: 'localized', label: 'admin.field.title', required: true },
    { name: 'slug', kind: 'slug', label: 'admin.field.slug', hint: 'admin.field.slugHint', required: true },
    { name: 'published_at', kind: 'datetime', label: 'admin.field.publishedAt', hint: 'admin.field.publishedHint' },
    { name: 'excerpt', kind: 'localizedLong', label: 'admin.field.excerpt' },
    { name: 'body', kind: 'localizedRich', label: 'admin.field.body', required: true },
    image,
  ],
};

export const bookingSettings: ResourceConfig = {
  id: 'bookingSettings',
  table: 'booking_settings',
  key: 'id',
  title: 'admin.resource.bookingSettings',
  summary: () => '',
  sortable: false,
  singleton: { keyValue: 1 },
  fields: [
    { name: 'booking_enabled', kind: 'boolean', label: 'admin.field.bookingEnabled' },
    { name: 'min_notice_minutes', kind: 'number', label: 'admin.field.minNotice', hint: 'admin.field.minutesHint', required: true },
    { name: 'horizon_days', kind: 'number', label: 'admin.field.horizon', required: true },
    { name: 'slot_step_minutes', kind: 'number', label: 'admin.field.slotStep', hint: 'admin.field.slotStepHint', required: true },
    { name: 'cancel_cutoff_minutes', kind: 'number', label: 'admin.field.cancelCutoff', hint: 'admin.field.minutesHint', required: true },
    { name: 'policy', kind: 'localizedLong', label: 'admin.field.policy', required: true },
    { name: 'timezone', kind: 'text', label: 'admin.field.timezone', hint: 'admin.field.timezoneHint', required: true },
  ],
};

const weekday = (d: unknown) =>
  typeof d === 'number' ? new Intl.DateTimeFormat(i18n.language, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2027, 2, 7 + d)) : '';
const hhmm = (t: unknown) => (typeof t === 'string' ? t.slice(0, 5) : '');

export const hours: ResourceConfig = {
  id: 'hours',
  table: 'weekly_hours',
  key: 'id',
  title: 'admin.resource.hours',
  summary: (r) => `${weekday(r.weekday)} · ${hhmm(r.start_time)}–${hhmm(r.end_time)}`,
  sortable: false,
  orderBy: { column: 'weekday', ascending: true },
  fields: [
    { name: 'weekday', kind: 'weekday', label: 'admin.field.weekday', required: true },
    { name: 'start_time', kind: 'time', label: 'admin.field.opens', required: true },
    { name: 'end_time', kind: 'time', label: 'admin.field.closes', required: true },
  ],
};

export const overrides: ResourceConfig = {
  id: 'overrides',
  table: 'date_overrides',
  key: 'day',
  title: 'admin.resource.overrides',
  summary: (r) => `${String(r.day ?? '')} · ${r.closed ? i18n.t('admin.field.closedDay') : `${hhmm(r.start_time)}–${hhmm(r.end_time)}`}`,
  sortable: false,
  orderBy: { column: 'day', ascending: true },
  defaults: { closed: true },
  fields: [
    { name: 'day', kind: 'date', label: 'admin.field.day', required: true },
    { name: 'closed', kind: 'boolean', label: 'admin.field.closedDay' },
    { name: 'start_time', kind: 'time', label: 'admin.field.opens', hint: 'admin.field.overrideHint' },
    { name: 'end_time', kind: 'time', label: 'admin.field.closes' },
    { name: 'note', kind: 'text', label: 'admin.field.note' },
  ],
};

/** Sidebar order. SSOT for routes + nav. */
export const RESOURCES: readonly ResourceConfig[] = [
  pages, sections, services, priceGroups, priceItems, benefits, testimonials, faqs, credentials, classes, posts,
];

/** Opening hours: same generic list + form, listed under Booking in the sidebar. */
export const BOOKING_RESOURCES: readonly ResourceConfig[] = [hours, overrides];

export function findResource(id: string | undefined): ResourceConfig | undefined {
  return [...RESOURCES, ...BOOKING_RESOURCES].find((r) => r.id === id);
}

export function isSaved(row: Row, config: ResourceConfig): boolean {
  return row[config.key] !== undefined && row[config.key] !== null && row[config.key] !== '';
}
