import * as z from 'zod/mini';

// zod/mini: public entry budget (classic ~5x bigger, zod docs). Functional API: z.pipe / z.nullish.
// Row schemas for site_content() (snake_case rows), mapped to camelCase domain types.
// Hand-written until `pnpm db:types` runs against the hosted project (BACKLOG).

export const localized = z.object({ en: z.string(), es: z.nullish(z.string()) });
const loc = z.pipe(z.nullish(localized), z.transform((v) => v ?? null));

const settings = z.pipe(
  z.object({
    business_name: z.string(),
    tagline: loc,
    phone: z.string(),
    email: z.string(),
    address_street: z.string(),
    address_suite: z.string(),
    address_city: z.string(),
    address_region: z.string(),
    address_postal: z.string(),
    parking_note: loc,
    accessibility_note: loc,
    language_note: loc,
    facebook_url: z.string(),
    reviews_url: z.string(),
    logo_path: z.string(),
    credits: loc,
    footer_tagline: loc,
    timezone: z.string(),
    map_lat: z.nullish(z.number()),
    map_lng: z.nullish(z.number()),
  }),
  z.transform((s) => ({
    businessName: s.business_name,
    tagline: s.tagline,
    phone: s.phone,
    email: s.email,
    address: {
      street: s.address_street,
      suite: s.address_suite,
      city: s.address_city,
      region: s.address_region,
      postal: s.address_postal,
    },
    parkingNote: s.parking_note,
    accessibilityNote: s.accessibility_note,
    languageNote: s.language_note,
    facebookUrl: s.facebook_url,
    reviewsUrl: s.reviews_url,
    logoPath: s.logo_path,
    credits: s.credits,
    footerTagline: s.footer_tagline,
    timezone: s.timezone,
    map: s.map_lat != null && s.map_lng != null ? { lat: s.map_lat, lng: s.map_lng } : null,
  })),
);

const copy = z.object({ key: z.string(), lang: z.enum(['en', 'es']), value: z.string() });

const page = z.pipe(
  z.object({
    slug: z.string(),
    sort: z.number(),
    show_in_nav: z.boolean(),
    nav_label: localized,
    title: localized,
    description: localized,
    hero_path: z.string(),
    hero_caption: loc,
  }),
  z.transform((p) => ({
    slug: p.slug,
    showInNav: p.show_in_nav,
    navLabel: p.nav_label,
    title: p.title,
    description: p.description,
    heroPath: p.hero_path,
    heroCaption: p.hero_caption,
  })),
);

const section = z.pipe(
  z.object({
    id: z.string(),
    page_slug: z.string(),
    kind: z.enum(['text', 'note', 'quote']),
    heading: loc,
    body: localized,
    image_path: z.string(),
    caption: loc,
  }),
  z.transform((s) => ({
    id: s.id,
    pageSlug: s.page_slug,
    kind: s.kind,
    heading: s.heading,
    body: s.body,
    imagePath: s.image_path,
    caption: s.caption,
  })),
);

const service = z.pipe(
  z.object({
    id: z.string(),
    slug: z.string(),
    featured: z.boolean(),
    name: localized,
    summary: loc,
    body: loc,
    image_path: z.string(),
    // booking columns (booking migration); absent in older dumps
    duration_minutes: z.nullish(z.number()),
    price_cents: z.nullish(z.number()),
    bookable: z.nullish(z.boolean()),
  }),
  z.transform((s) => ({
    id: s.id,
    slug: s.slug,
    featured: s.featured,
    name: s.name,
    summary: s.summary,
    body: s.body,
    imagePath: s.image_path,
    durationMinutes: s.duration_minutes ?? null,
    priceCents: s.price_cents ?? null,
    bookable: Boolean(s.bookable && s.duration_minutes),
  })),
);

const priceGroup = z.object({ id: z.string(), name: localized, note: loc });
const priceItem = z.pipe(
  z.object({ id: z.string(), group_id: z.string(), label: localized, price_cents: z.number(), note: loc }),
  z.transform((i) => ({ id: i.id, groupId: i.group_id, label: i.label, priceCents: i.price_cents, note: i.note })),
);
const benefitGroup = z.object({ id: z.string(), name: localized, items: z.array(localized) });
const testimonial = z.object({ id: z.string(), quote: localized, author: z.string(), place: z.string() });
const faq = z.object({ id: z.string(), question: localized, answer: localized });
const credential = z.object({ id: z.string(), period: z.string(), title: localized, url: z.string() });
const klass = z.object({ id: z.string(), title: localized, summary: loc, body: localized });
const post = z.pipe(
  z.object({
    id: z.string(),
    slug: z.string(),
    title: localized,
    excerpt: loc,
    body: localized,
    image_path: z.string(),
    published_at: z.string(),
  }),
  z.transform((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    body: p.body,
    imagePath: p.image_path,
    publishedAt: p.published_at,
  })),
);

export const siteContentSchema = z.object({
  settings,
  copy: z.array(copy),
  pages: z.array(page),
  sections: z.array(section),
  services: z.array(service),
  priceGroups: z.array(priceGroup),
  priceItems: z.array(priceItem),
  benefitGroups: z.array(benefitGroup),
  testimonials: z.array(testimonial),
  faqs: z.array(faq),
  credentials: z.array(credential),
  classes: z.array(klass),
  posts: z.array(post),
});

export type SiteContent = z.output<typeof siteContentSchema>;
export type SiteSettings = SiteContent['settings'];
export type Page = SiteContent['pages'][number];
export type PageSection = SiteContent['sections'][number];
export type Service = SiteContent['services'][number];
export type Post = SiteContent['posts'][number];
