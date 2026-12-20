import { EMPTY_DETAILS, validateDetails } from './detailsSchema';

const ok = { ...EMPTY_DETAILS, name: ' Ana ', email: 'ana@example.com', agree: true };

describe('validateDetails', () => {
  it('passes and trims', () => {
    const r = validateDetails(ok);
    expect(r).toMatchObject({ ok: true, data: { name: 'Ana', email: 'ana@example.com', phone: '' } });
  });

  it('requires name, email and policy agreement', () => {
    expect(validateDetails(EMPTY_DETAILS)).toEqual({
      ok: false,
      errors: { name: 'booking.form.required', email: 'booking.form.required', agree: 'booking.form.agree' },
    });
  });

  it('rejects bad email and long notes', () => {
    const r = validateDetails({ ...ok, email: 'nope', notes: 'x'.repeat(2001) });
    expect(r).toEqual({ ok: false, errors: { email: 'booking.form.invalidEmail', notes: 'booking.form.tooLong' } });
  });
});
