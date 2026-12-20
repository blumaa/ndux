import { describe, expect, it } from 'vitest';
import { apptErrorKey } from './errors';

describe('apptErrorKey', () => {
  it('maps RPC error codes to messages', () => {
    expect(apptErrorKey(new Error('slot_taken'))).toBe('admin.appt.error.slot_taken');
    expect(apptErrorKey(new Error('not_found'))).toBe('admin.appt.error.not_found');
  });

  it('returns null for anything else', () => {
    expect(apptErrorKey(new Error('boom'))).toBeNull();
    expect(apptErrorKey('slot_taken')).toBeNull();
  });
});
