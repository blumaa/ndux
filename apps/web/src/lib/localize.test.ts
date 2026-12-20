import { describe, expect, it } from 'vitest';
import { localize } from './localize';

describe('localize', () => {
  it('returns requested language', () => {
    expect(localize({ en: 'Hello', es: 'Hola' }, 'es')).toBe('Hola');
  });
  it('falls back to en when translation missing or blank', () => {
    expect(localize({ en: 'Hello' }, 'es')).toBe('Hello');
    expect(localize({ en: 'Hello', es: '   ' }, 'es')).toBe('Hello');
  });
  it('empty string for null field', () => {
    expect(localize(null, 'en')).toBe('');
  });
});
