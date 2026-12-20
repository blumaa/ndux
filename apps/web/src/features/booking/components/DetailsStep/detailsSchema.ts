import * as z from 'zod/mini';

const ERROR_KEYS = ['booking.form.required', 'booking.form.tooLong', 'booking.form.invalidEmail', 'booking.form.agree'] as const;
export type DetailsErrorKey = (typeof ERROR_KEYS)[number];

const isErrorKey = (m: string): m is DetailsErrorKey => (ERROR_KEYS as readonly string[]).includes(m);

const text = (max: number) =>
  z.string().check(z.trim(), z.minLength(1, 'booking.form.required'), z.maxLength(max, 'booking.form.tooLong'));
const optional = (max: number) => z.string().check(z.trim(), z.maxLength(max, 'booking.form.tooLong'));

/** Mirrors book_slot's _check_client (SQL stays the authority). Messages are i18n keys. */
export const detailsSchema = z.object({
  name: text(120),
  email: z.pipe(text(254), z.email('booking.form.invalidEmail')),
  phone: optional(40),
  notes: optional(2000),
  firstVisit: z.boolean(),
  agree: z.literal(true, 'booking.form.agree'),
  website: z.string(),
});

export type DetailsValues = Omit<z.input<typeof detailsSchema>, 'agree'> & { agree: boolean };
export type Details = z.output<typeof detailsSchema>;
export type DetailsErrors = Partial<Record<keyof DetailsValues, DetailsErrorKey>>;

export const EMPTY_DETAILS: DetailsValues = { name: '', email: '', phone: '', notes: '', firstVisit: false, agree: false, website: '' };

type Result = { ok: true; data: Details } | { ok: false; errors: DetailsErrors };

export function validateDetails(values: DetailsValues): Result {
  const parsed = z.safeParse(detailsSchema, values);
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: DetailsErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof DetailsValues;
    errors[key] ??= isErrorKey(issue.message) ? issue.message : 'booking.form.required';
  }
  return { ok: false, errors };
}
