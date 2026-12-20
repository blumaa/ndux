import type { FieldDef } from '../resources/types';
import { emptyForm, fromForm, toForm, validate } from './fields';

const f = (kind: FieldDef['kind'], extra: Partial<FieldDef> = {}): FieldDef => ({ name: 'x', kind, label: 'admin.field.title', ...extra });

describe('toForm / fromForm', () => {
  it('text: null becomes empty string, round trip trims', () => {
    expect(toForm(f('text'), null)).toBe('');
    expect(fromForm(f('text'), '  hi ')).toBe('hi');
  });

  it('localized: fills both langs, drops blank es, blank optional en = null', () => {
    expect(toForm(f('localized'), { en: 'Hi' })).toEqual({ en: 'Hi', es: '' });
    expect(fromForm(f('localized'), { en: 'Hi', es: ' ' })).toEqual({ en: 'Hi' });
    expect(fromForm(f('localized'), { en: 'Hi', es: 'Hola' })).toEqual({ en: 'Hi', es: 'Hola' });
    expect(fromForm(f('localized'), { en: '', es: '' })).toBeNull();
  });

  it('localizedRich: empty editor paragraph counts as blank', () => {
    expect(fromForm(f('localizedRich'), { en: '<p></p>', es: '<p></p>' })).toBeNull();
    expect(fromForm(f('localizedRich'), { en: '<p>Hi</p>', es: '<p></p>' })).toEqual({ en: '<p>Hi</p>' });
  });

  it('coordinate: signed decimal degrees, blank = null', () => {
    expect(toForm(f('coordinate'), -93.2840381)).toBe('-93.2840381');
    expect(toForm(f('coordinate'), null)).toBe('');
    expect(fromForm(f('coordinate'), ' 44.9664269 ')).toBe(44.9664269);
    expect(fromForm(f('coordinate'), '')).toBeNull();
  });

  it('time: drops seconds, blank = null', () => {
    expect(toForm(f('time'), '10:00:00')).toBe('10:00');
    expect(toForm(f('time'), null)).toBe('');
    expect(fromForm(f('time'), '09:30')).toBe('09:30');
    expect(fromForm(f('time'), '')).toBeNull();
  });

  it('date: plain day string, blank = null', () => {
    expect(toForm(f('date'), '2027-03-02')).toBe('2027-03-02');
    expect(fromForm(f('date'), '2027-03-02')).toBe('2027-03-02');
    expect(fromForm(f('date'), '')).toBeNull();
  });

  it('weekday: int column round trip', () => {
    expect(toForm(f('weekday'), 0)).toBe('0');
    expect(toForm(f('weekday'), undefined)).toBe('');
    expect(fromForm(f('weekday'), '6')).toBe(6);
    expect(fromForm(f('weekday'), '')).toBeNull();
  });

  it('money: cents to dollars and back', () => {
    expect(toForm(f('money'), 10000)).toBe('100.00');
    expect(toForm(f('money'), null)).toBe('');
    expect(fromForm(f('money'), '45.5')).toBe(4550);
    expect(fromForm(f('money'), '')).toBeNull();
  });

  it('number and boolean', () => {
    expect(toForm(f('number'), 60)).toBe('60');
    expect(fromForm(f('number'), '75')).toBe(75);
    expect(fromForm(f('number'), '')).toBeNull();
    expect(toForm(f('boolean'), null)).toBe(false);
    expect(fromForm(f('boolean'), true)).toBe(true);
  });

  it('localizedList: drops rows with blank en', () => {
    expect(toForm(f('localizedList'), [{ en: 'a', es: 'b' }])).toEqual([{ en: 'a', es: 'b' }]);
    expect(fromForm(f('localizedList'), [{ en: 'a', es: '' }, { en: ' ', es: 'x' }])).toEqual([{ en: 'a' }]);
  });

  it('datetime: ISO to local input value and back', () => {
    const iso = new Date(2026, 0, 2, 9, 30).toISOString();
    expect(toForm(f('datetime'), iso)).toBe('2026-01-02T09:30');
    expect(fromForm(f('datetime'), '2026-01-02T09:30')).toBe(iso);
    expect(fromForm(f('datetime'), '')).toBeNull();
  });
});

describe('validate', () => {
  it('flags required blanks, bad slug, bad money, bad email and url', () => {
    const fields: FieldDef[] = [
      { name: 'title', kind: 'localized', label: 'admin.field.title', required: true },
      { name: 'slug', kind: 'slug', label: 'admin.field.slug', required: true },
      { name: 'price', kind: 'money', label: 'admin.field.price' },
      { name: 'email', kind: 'email', label: 'admin.field.email' },
      { name: 'site', kind: 'url', label: 'admin.field.url' },
    ];
    const values = { title: { en: ' ', es: 'x' }, slug: 'Bad Slug', price: '-1', email: 'nope', site: 'ftp://x' };
    expect(validate(fields, values)).toEqual({
      title: 'admin.error.required',
      slug: 'admin.error.slug',
      price: 'admin.error.number',
      email: 'admin.error.email',
      site: 'admin.error.url',
    });
  });

  it('passes valid values', () => {
    const fields: FieldDef[] = [{ name: 'title', kind: 'localized', label: 'admin.field.title', required: true }];
    expect(validate(fields, { title: { en: 'Hi', es: '' } })).toEqual({});
  });
});

it('emptyForm builds blank values from defaults', () => {
  const fields: FieldDef[] = [
    { name: 'title', kind: 'localized', label: 'admin.field.title' },
    { name: 'active', kind: 'boolean', label: 'admin.field.active' },
  ];
  expect(emptyForm(fields, { active: true })).toEqual({ title: { en: '', es: '' }, active: true });
});
