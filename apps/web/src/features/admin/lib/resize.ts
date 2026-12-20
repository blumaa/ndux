import { FULL_WIDTH, THUMB_WIDTH } from '@/lib/media';

/** Long edge at most `max`. Never upscales. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Storage object name: slug + suffix (no overwrite of an existing image) + .webp (what we encode). */
export function mediaName(fileName: string, suffix: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'image'}-${suffix}.webp`;
}

async function encode(bitmap: ImageBitmap, max: number): Promise<Blob> {
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d unavailable');
  ctx.drawImage(bitmap, 0, 0, width, height);
  return canvas.convertToBlob({ type: 'image/webp', quality: 0.82 });
}

/** Browser-side resize: the two sizes lib/media expects. No paid Supabase image transforms. */
export async function resizeImage(file: File): Promise<{ full: Blob; thumb: Blob }> {
  const bitmap = await createImageBitmap(file);
  try {
    return { full: await encode(bitmap, FULL_WIDTH), thumb: await encode(bitmap, THUMB_WIDTH) };
  } finally {
    bitmap.close();
  }
}
