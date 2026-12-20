import { mediaSrcSet, mediaUrl } from '@/lib/media';
import styles from './MediaImage.module.css';

interface MediaImageProps {
  path: string;
  /** Empty string = decorative. */
  alt: string;
  /** Layout width hint for srcset choice. */
  sizes?: string;
  /** Above the fold (LCP): eager + high priority. Else lazy. */
  priority?: boolean;
  /** Box reserved before load: no layout shift. */
  ratio?: 'wide' | 'landscape' | 'square' | 'portrait';
  /** `contain` for art that must not crop (logo). */
  fit?: 'cover' | 'contain';
  className?: string;
}

/** Storage image with 640/2048 srcset (pre-resized at upload; no paid transforms). */
export function MediaImage({ path, alt, sizes = '100vw', priority, ratio = 'landscape', fit = 'cover', className }: MediaImageProps) {
  if (!path) return null;
  const srcSet = mediaSrcSet(path);
  return (
    <img
      src={mediaUrl(path)}
      srcSet={srcSet || undefined}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={[styles.img, styles[ratio], styles[fit], className].filter(Boolean).join(' ')}
    />
  );
}
