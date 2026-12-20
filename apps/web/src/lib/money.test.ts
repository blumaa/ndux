import { formatPrice } from './money';

describe('formatPrice', () => {
  it('drops cents when whole dollars', () => {
    expect(formatPrice(10000, 'en')).toBe('$100');
  });
  it('keeps cents when present', () => {
    expect(formatPrice(4550, 'en')).toBe('$45.50');
  });
  it('uses USD in Spanish too (US business)', () => {
    expect(formatPrice(10000, 'es')).toMatch(/100/);
    expect(formatPrice(10000, 'es')).toMatch(/\$|US/);
  });
});
