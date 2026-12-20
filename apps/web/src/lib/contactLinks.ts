/** `612-710-8248` → `tel:+16127108248` (US numbers; E.164 for tel: links). */
export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `tel:+${digits.length === 10 ? `1${digits}` : digits}`;
}

export function mapsHref(address: { street: string; city: string; region: string; postal: string }): string {
  const q = `${address.street}, ${address.city}, ${address.region} ${address.postal}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export type MapPin = { lat: number; lng: number };

const OSM = 'https://www.openstreetmap.org';
// Half-size of the embed's bounding box in degrees (~ a few city blocks around the pin).
const SPAN = { lat: 0.002, lng: 0.004 };

/** OpenStreetMap embed iframe src (free, no key). Format from OSM's Share > HTML export. */
export function osmEmbedSrc(pin: MapPin): string {
  const bbox = [pin.lng - SPAN.lng, pin.lat - SPAN.lat, pin.lng + SPAN.lng, pin.lat + SPAN.lat].join(',');
  const q = new URLSearchParams({ bbox, layer: 'mapnik', marker: `${pin.lat},${pin.lng}` });
  return `${OSM}/export/embed.html?${q}`;
}

export function osmLargerHref(pin: MapPin): string {
  return `${OSM}/?mlat=${pin.lat}&mlon=${pin.lng}#map=17/${pin.lat}/${pin.lng}`;
}
