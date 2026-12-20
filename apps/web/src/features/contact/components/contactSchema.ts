import * as z from 'zod/mini';

const ERROR_KEYS = ['contact.required', 'contact.tooLong', 'contact.invalidEmail'] as const;
export type ContactErrorKey = (typeof ERROR_KEYS)[number];

function isErrorKey(message: string): message is ContactErrorKey {
  return (ERROR_KEYS as readonly string[]).includes(message);
}

/** Trimmed, required, capped. */
const text = (max: number) =>
  z.string().check(z.trim(), z.minLength(1, 'contact.required'), z.maxLength(max, 'contact.tooLong'));

/** Mirrors submit_contact's checks (SQL stays the authority). Messages are i18n keys. */
export const contactSchema = z.object({
  name: text(120),
  email: z.pipe(text(254), z.email('contact.invalidEmail')),
  phone: z.string().check(z.trim(), z.maxLength(40, 'contact.tooLong')),
  message: text(5000),
  website: z.string(),
});

export type ContactValues = z.input<typeof contactSchema>;
export type ContactErrors = Partial<Record<keyof ContactValues, ContactErrorKey>>;

type Result = { ok: true; data: z.output<typeof contactSchema> } | { ok: false; errors: ContactErrors };

export function validateContact(values: ContactValues): Result {
  const parsed = z.safeParse(contactSchema, values);
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: ContactErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof ContactValues;
    // Only zod built-ins (type mismatch) lack our keys; inputs are strings, so treat as required.
    errors[key] ??= isErrorKey(issue.message) ? issue.message : 'contact.required';
  }
  return { ok: false, errors };
}
