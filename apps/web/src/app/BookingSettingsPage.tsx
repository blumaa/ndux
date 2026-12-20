import { useTranslation } from 'react-i18next';
import { AdminPage } from '@/components/AdminPage/AdminPage';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { bookingSettings, hours, overrides, SingletonForm } from '@/features/admin';
import { CalendarConnection } from '@/features/appointments';
import styles from './BookingSettingsPage.module.css';

/** Booking rules (admin feature) + calendar link (appointments feature): they meet here. */
export function BookingSettingsPage() {
  const { t } = useTranslation();
  return (
    <AdminPage title={t('admin.resource.bookingSettings')} intro={t('admin.bookingSettings.intro')}>
      <CalendarConnection />
      <nav aria-label={t('admin.bookingSettings.more')} className={styles.links}>
        {[hours, overrides].map((r) => (
          <ButtonLink key={r.id} to={`/admin/content/${r.id}`} variant="secondary" size="sm">
            {t(r.title)}
          </ButtonLink>
        ))}
      </nav>
      <SingletonForm config={bookingSettings} />
    </AdminPage>
  );
}
