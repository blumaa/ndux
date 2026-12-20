import fixture from './__fixtures__/site-content.json';
import { siteContentSchema } from './contentSchema';
import { fetchSiteContent } from './content';

describe('siteContentSchema (fixture = migrations replayed, pnpm demo:data)', () => {
  const content = siteContentSchema.parse(fixture);

  it('maps settings to camelCase', () => {
    expect(content.settings.phone).toBe('612-710-8248');
    expect(content.settings.address.city).toBe('Minneapolis');
    expect(content.settings.tagline?.es).toBeTruthy();
  });

  it('keeps sort order and nav flags', () => {
    expect(content.pages[0]!.slug).toBe('home');
    expect(content.pages.every((p) => typeof p.showInNav === 'boolean')).toBe(true);
  });

  it('maps price items with group ids', () => {
    const ids = new Set(content.priceGroups.map((g) => g.id));
    expect(content.priceItems.every((i) => ids.has(i.groupId))).toBe(true);
  });

  it('service bookable needs a duration', () => {
    expect(content.services.filter((s) => s.bookable).every((s) => s.durationMinutes)).toBe(true);
  });
});

describe('fetchSiteContent', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('calls the site_content rpc and parses it', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(fixture)));
    vi.stubGlobal('fetch', fetchMock);
    const content = await fetchSiteContent();
    expect(fetchMock.mock.calls[0]![0]).toMatch(/\/rest\/v1\/rpc\/site_content$/);
    expect(content.faqs.length).toBeGreaterThan(0);
  });
});
