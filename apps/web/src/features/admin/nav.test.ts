import { describe, expect, it } from 'vitest';
import { activeHref } from './nav';

describe('activeHref', () => {
  it('matches nested paths to their section', () => {
    expect(activeHref('/admin/content/faqs/abc')).toBe('/admin/content/faqs');
  });

  it('does not match a sibling that shares a prefix', () => {
    expect(activeHref('/admin/content/priceItems')).toBe('/admin/content/priceItems');
    expect(activeHref('/admin/settingsx')).toBeUndefined();
  });

  it('is undefined on the dashboard', () => {
    expect(activeHref('/admin')).toBeUndefined();
  });
});
