import { fixtureContent } from '@/test-utils/content';
import { localBusinessJsonLd, serializeJsonLd } from './jsonLd';

describe('jsonLd', () => {
  it('maps settings to a LocalBusiness', () => {
    const ld = localBusinessJsonLd(fixtureContent().settings, 'https://x.test', 'https://x.test/logo.jpg');
    expect(ld['@type']).toBe('HealthAndBeautyBusiness');
    expect(ld.telephone).toBe('612-710-8248');
    expect(ld.address.addressLocality).toBe('Minneapolis');
    expect(ld.address.streetAddress).toMatch(/Suite 303/);
  });
  it('escapes < so content cannot end the script element', () => {
    expect(serializeJsonLd({ a: '</script>' })).not.toContain('</script>');
  });
});
