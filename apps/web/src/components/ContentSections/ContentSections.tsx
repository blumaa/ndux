import { Heading } from '@mond-design-system/react';
import type { PageSection } from '@/api/content';
import { RichText } from '@/components/RichText/RichText';
import { MediaImage } from '@/components/MediaImage/MediaImage';
import { useLocalize } from '@/lib/i18n/useLang';
import styles from './ContentSections.module.css';

/** Admin-editable page blocks, in order. text = heading + prose; note = set-apart aside; quote = pull quote. */
export function ContentSections({ sections }: { sections: readonly PageSection[] }) {
  const l = useLocalize();
  return (
    <div className={styles.flow}>
      {sections.map((section) => {
        const heading = l(section.heading);
        const caption = l(section.caption);
        if (section.kind === 'quote') {
          return (
            <figure key={section.id} className={styles.quote}>
              <blockquote>
                <RichText html={l(section.body)} />
              </blockquote>
              {caption && <figcaption>{caption}</figcaption>}
            </figure>
          );
        }
        if (section.kind === 'note') {
          return (
            <aside key={section.id} className={styles.note} aria-label={heading || undefined}>
              {heading && <Heading level={3}>{heading}</Heading>}
              <RichText html={l(section.body)} />
            </aside>
          );
        }
        return (
          <section key={section.id} className={styles.text} aria-label={heading || undefined}>
            {heading && <Heading level={2} className={styles.heading}>{heading}</Heading>}
            {section.imagePath && <MediaImage path={section.imagePath} alt={caption} sizes="(width >= 600px) 38rem, 100vw" className={styles.image} />}
            <RichText html={l(section.body)} />
          </section>
        );
      })}
    </div>
  );
}
