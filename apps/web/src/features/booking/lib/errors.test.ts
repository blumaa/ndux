import { ApiError } from '@/lib/rest';
import { bookingErrorKey, readToken } from './errors';

describe('bookingErrorKey', () => {
  it('maps known codes', () => {
    expect(bookingErrorKey(new ApiError('slot_taken', 409))).toBe('booking.error.slot_taken');
    expect(bookingErrorKey(new ApiError('too_late', 400))).toBe('booking.error.too_late');
    expect(bookingErrorKey(new ApiError('network', 0))).toBe('booking.error.network');
  });
  it('unknown codes and plain errors fall back', () => {
    expect(bookingErrorKey(new ApiError('http_500', 500))).toBe('booking.error.generic');
    expect(bookingErrorKey(new Error('x'))).toBe('booking.error.generic');
  });
});

describe('readToken', () => {
  it('reads t from the fragment', () => {
    expect(readToken('#t=abc_-123')).toBe('abc_-123');
    expect(readToken('#x=1&t=tok')).toBe('tok');
  });
  it('null when absent or blank', () => {
    expect(readToken('')).toBeNull();
    expect(readToken('#t=')).toBeNull();
  });
});
