/** `612-710-8248` → `tel:+16127108248` (US numbers; E.164 for tel: links). */
export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `tel:+${digits.length === 10 ? `1${digits}` : digits}`;
}

export function mapsHref(address: { street: string; city: string; region: string; postal: string }): string {
  const q = `${address.street}, ${address.city}, ${address.region} ${address.postal}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
