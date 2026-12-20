/** Client keys hold `:` and `@`: always encode in URLs. */
export const clientPath = (key: string) => `/admin/clients/${encodeURIComponent(key)}`;
