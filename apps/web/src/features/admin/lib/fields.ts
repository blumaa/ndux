import type { Localized } from '@/lib/localize';
import type { AdminKey, FieldDef, FormValue, FormValues, LocalizedForm, Row } from '../resources/types';

/* Pure row <-> form conversion. DB shape stays exact (cents, ISO, Localized | null);
   form shape is what inputs hold (strings, booleans, both langs always present). */

const LOCALIZED = new Set(['localized', 'localizedLong', 'localizedRich']);
const SLUG = /^[a-z0-9-]+$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const URL_RE = /^https?:\/\/\S+$/;

const pad = (n: number) => String(n).padStart(2, '0');

function asLocalized(value: unknown): LocalizedForm {
  const v = (value ?? {}) as Partial<Localized>;
  return { en: v.en ?? '', es: v.es ?? '' };
}

/** Rich editor emits `<p></p>` for empty. Blank = no visible text. */
function isBlank(text: string, rich: boolean): boolean {
  const plain = rich ? text.replace(/<[^>]*>/g, '') : text;
  return plain.trim() === '';
}

function packLocalized(value: LocalizedForm, rich: boolean): Localized | null {
  if (isBlank(value.en, rich)) return null;
  const out: Localized = { en: rich ? value.en : value.en.trim() };
  if (!isBlank(value.es, rich)) out.es = rich ? value.es : value.es.trim();
  return out;
}

export function toForm(field: FieldDef, value: unknown): FormValue {
  switch (field.kind) {
    case 'boolean':
      return value === true;
    case 'number':
    case 'coordinate':
      return typeof value === 'number' ? String(value) : '';
    case 'money':
      return typeof value === 'number' ? (value / 100).toFixed(2) : '';
    case 'datetime': {
      if (typeof value !== 'string' || !value) return '';
      const d = new Date(value);
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    case 'time':
      return typeof value === 'string' ? value.slice(0, 5) : '';
    case 'weekday':
      return typeof value === 'number' ? String(value) : '';
    case 'localizedList':
      return Array.isArray(value) ? value.map(asLocalized) : [];
    default:
      if (LOCALIZED.has(field.kind)) return asLocalized(value);
      return typeof value === 'string' ? value : '';
  }
}

export function fromForm(field: FieldDef, value: FormValue): unknown {
  switch (field.kind) {
    case 'boolean':
      return value === true;
    case 'number':
    case 'coordinate': {
      const s = String(value).trim();
      return s === '' ? null : Number(s);
    }
    case 'money': {
      const s = String(value).trim();
      return s === '' ? null : Math.round(Number(s) * 100);
    }
    case 'datetime': {
      const s = String(value);
      return s === '' ? null : new Date(s).toISOString();
    }
    case 'time':
    case 'date': {
      const s = String(value).trim();
      return s === '' ? null : s;
    }
    case 'weekday': {
      const s = String(value).trim();
      return s === '' ? null : Number(s);
    }
    case 'localizedList':
      return (value as LocalizedForm[]).map((v) => packLocalized(v, false)).filter((v) => v !== null);
    default:
      if (LOCALIZED.has(field.kind)) return packLocalized(value as LocalizedForm, field.kind === 'localizedRich');
      return String(value).trim();
  }
}

export function rowToForm(fields: readonly FieldDef[], row: Row): FormValues {
  return Object.fromEntries(fields.map((f) => [f.name, toForm(f, row[f.name])]));
}

export function formToRow(fields: readonly FieldDef[], values: FormValues): Row {
  return Object.fromEntries(fields.map((f) => [f.name, fromForm(f, values[f.name] ?? toForm(f, undefined))]));
}

export function emptyForm(fields: readonly FieldDef[], defaults: Row = {}): FormValues {
  return rowToForm(fields, defaults);
}

export type FormErrors = Record<string, AdminKey>;

function fieldError(field: FieldDef, value: FormValue): AdminKey | undefined {
  if (LOCALIZED.has(field.kind)) {
    const blank = isBlank((value as LocalizedForm).en, field.kind === 'localizedRich');
    return field.required && blank ? 'admin.error.required' : undefined;
  }
  if (typeof value !== 'string') return undefined;
  const s = value.trim();
  if (s === '') return field.required ? 'admin.error.required' : undefined;
  if (field.kind === 'slug' && !SLUG.test(s)) return 'admin.error.slug';
  if (field.kind === 'email' && !EMAIL.test(s)) return 'admin.error.email';
  if (field.kind === 'url' && !URL_RE.test(s)) return 'admin.error.url';
  if ((field.kind === 'number' || field.kind === 'money') && !(Number(s) >= 0)) return 'admin.error.number';
  return undefined;
}

export function validate(fields: readonly FieldDef[], values: FormValues): FormErrors {
  const errors: FormErrors = {};
  for (const field of fields) {
    const error = fieldError(field, values[field.name] ?? toForm(field, undefined));
    if (error) errors[field.name] = error;
  }
  return errors;
}
