import type { ReactNode } from 'react';
import { Heading, Text } from '@mond-design-system/react';
import { MediaImage } from '@/components/MediaImage/MediaImage';
import styles from './PageHero.module.css';

interface PageHeroProps {
  title: string;
  eyebrow?: string;
  lead?: string;
  imagePath: string;
  imageAlt: string;
  caption?: string | null;
  /** CTAs under the lead. */
  children?: ReactNode;
}

/** Page opener: title beside the page's flower photo (Nicole's own). Image is the LCP element: priority. */
export function PageHero({ title, eyebrow, lead, imagePath, imageAlt, caption, children }: PageHeroProps) {
  return (
    <section className={styles.hero} aria-labelledby="page-title">
      <div className={styles.inner}>
        <div className={styles.text}>
          {eyebrow && <Text variant="eyebrow" tone="accent">{eyebrow}</Text>}
          <Heading level={1} variant="display" id="page-title" className={styles.title}>
            {title}
          </Heading>
          {lead && <p className={styles.lead}>{lead}</p>}
          {children && <div className={styles.actions}>{children}</div>}
        </div>
        {imagePath && (
          <figure className={styles.figure}>
            <MediaImage path={imagePath} alt={imageAlt} priority ratio="square" sizes="(width >= 1024px) 28rem, 90vw" className={styles.image} />
            {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
          </figure>
        )}
      </div>
    </section>
  );
}
