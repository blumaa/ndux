import { useTranslation } from 'react-i18next';
import type { SiteContent } from '@/api/content';
import { useLocalize } from '@/lib/i18n/useLang';
import styles from './TestimonialList.module.css';

type Testimonial = SiteContent['testimonials'][number];

export function TestimonialList({ items, headingId }: { items: readonly Testimonial[]; headingId: string }) {
  const { t } = useTranslation();
  const l = useLocalize();
  if (!items.length) return null;
  return (
    <section className={styles.band} aria-labelledby={headingId}>
      <div className={styles.inner}>
        <h2 id={headingId} className={styles.title}>{t('testimonials.title')}</h2>
        <ul className={styles.grid}>
          {items.map((item) => (
            <li key={item.id}>
              <figure className={styles.card}>
                <blockquote className={styles.quote}>{l(item.quote)}</blockquote>
                <figcaption className={styles.who}>
                  <strong>{item.author}</strong>
                  {item.place && <span>{item.place}</span>}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
