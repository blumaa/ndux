import { mapsHref, telHref } from './contactLinks';

it('builds E.164 tel links', () => {
  expect(telHref('612-710-8248')).toBe('tel:+16127108248');
  expect(telHref('+1 (612) 710-8248')).toBe('tel:+16127108248');
});
it('builds a maps search link', () => {
  expect(mapsHref({ street: '314 Clifton Ave', city: 'Minneapolis', region: 'MN', postal: '55403' })).toContain('query=314%20Clifton%20Ave');
});
