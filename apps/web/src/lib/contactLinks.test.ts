import { mapsHref, osmEmbedSrc, osmLargerHref, telHref } from './contactLinks';

it('builds E.164 tel links', () => {
  expect(telHref('612-710-8248')).toBe('tel:+16127108248');
  expect(telHref('+1 (612) 710-8248')).toBe('tel:+16127108248');
});
it('builds a maps search link', () => {
  expect(mapsHref({ street: '314 Clifton Ave', city: 'Minneapolis', region: 'MN', postal: '55403' })).toContain('query=314%20Clifton%20Ave');
});
it('builds an OpenStreetMap embed centred on the pin, and a larger-map link', () => {
  const pin = { lat: 44.9664269, lng: -93.2840381 };
  const embed = new URL(osmEmbedSrc(pin));
  expect(embed.origin + embed.pathname).toBe('https://www.openstreetmap.org/export/embed.html');
  expect(embed.searchParams.get('marker')).toBe('44.9664269,-93.2840381');
  const [minLng = 0, minLat = 0, maxLng = 0, maxLat = 0] = (embed.searchParams.get('bbox') ?? '').split(',').map(Number);
  expect(minLng < pin.lng && pin.lng < maxLng && minLat < pin.lat && pin.lat < maxLat).toBe(true);
  expect(osmLargerHref(pin)).toBe('https://www.openstreetmap.org/?mlat=44.9664269&mlon=-93.2840381#map=17/44.9664269/-93.2840381');
});
