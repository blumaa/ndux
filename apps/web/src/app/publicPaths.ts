// Indexable public pages, without the language prefix ('' = home). SSOT for sitemap + route tests.
// Booking + manage pages stay out: transactional, not content.
export const PUBLIC_PATHS = ['', 'services', 'benefits', 'classes', 'about', 'faqs', 'writings', 'contact'] as const;
