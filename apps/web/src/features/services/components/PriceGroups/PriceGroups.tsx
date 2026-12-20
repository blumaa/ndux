import { useTranslation } from 'react-i18next';
import { useSiteContent } from '@/api/content';
import { SectionTitle } from '@/components/SectionTitle/SectionTitle';
import { useLang, useLocalize } from '@/lib/i18n/useLang';
import { formatPrice } from '@/lib/money';
import styles from './PriceGroups.module.css';

export function PriceGroups() {
  const { t } = useTranslation();
  const lang = useLang();
  const l = useLocalize();
  const { priceGroups, priceItems } = useSiteContent();
  if (!priceGroups.length) return null;

  return (
    <section aria-labelledby="pricing-title">
      <SectionTitle id="pricing-title">{t('services.pricingTitle')}</SectionTitle>
      <div className={styles.grid}>
        {priceGroups.map((group) => {
          const id = `price-group-${group.id}`;
          return (
            <section key={group.id} aria-labelledby={id} className={styles.group}>
              <h3 id={id} className={styles.name}>{l(group.name)}</h3>
              <dl className={styles.items}>
                {priceItems
                  .filter((item) => item.groupId === group.id)
                  .map((item) => (
                    <div key={item.id} className={styles.row}>
                      <dt>
                        {l(item.label)}
                        {item.note && <span className={styles.itemNote}>{l(item.note)}</span>}
                      </dt>
                      <dd>{formatPrice(item.priceCents, lang)}</dd>
                    </div>
                  ))}
              </dl>
              {group.note && <p className={styles.note}>{l(group.note)}</p>}
            </section>
          );
        })}
      </div>
    </section>
  );
}
