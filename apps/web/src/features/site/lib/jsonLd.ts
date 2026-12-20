import type { SiteSettings } from '@/api/content';

/** schema.org LocalBusiness subtype for Google rich results. Facts only from site_settings (SSOT). */
export function localBusinessJsonLd(settings: SiteSettings, siteUrl: string, logoUrl: string) {
  const { address } = settings;
  return {
    '@context': 'https://schema.org',
    '@type': 'HealthAndBeautyBusiness',
    name: settings.businessName,
    url: siteUrl,
    logo: logoUrl,
    image: logoUrl,
    telephone: settings.phone,
    email: settings.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: [address.street, address.suite].filter(Boolean).join(', '),
      addressLocality: address.city,
      addressRegion: address.region,
      postalCode: address.postal,
      addressCountry: 'US',
    },
    sameAs: [settings.facebookUrl].filter(Boolean),
    knowsLanguage: ['en', 'es'],
  };
}

/** JSON in a <script> must not close the tag early. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
