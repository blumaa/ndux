import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PageShell } from '@/components/PageShell/PageShell';
import { Seo } from '@/components/Seo/Seo';
import styles from './BookPage.module.css';

/** Shared shell for /book and /manage: transactional pages, so noindex and no hero photo. */
export function BookingFrame({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <>
      <Seo title={`${title} · Wild Crocus`} description={t('booking.description')} noindex />
      <PageShell>
        <div className={styles.frame}>
          <h1 className={styles.title}>{title}</h1>
          <div className={styles.panel}>{children}</div>
        </div>
      </PageShell>
    </>
  );
}
