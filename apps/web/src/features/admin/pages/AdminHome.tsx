import { Heading } from '@mond-design-system/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMessages, unreadCount } from '../api/inbox';
import { AdminPage } from '@/components/AdminPage/AdminPage';
import { ADMIN_NAV } from '../nav';
import styles from './AdminHome.module.css';

export function AdminHome() {
  const { t } = useTranslation();
  const messages = useMessages();
  const unread = messages.data ? unreadCount(messages.data) : 0;

  return (
    <AdminPage title={t('admin.dashboard')} intro={t('admin.home.intro')}>
      {unread > 0 && (
        <p className={styles.notice}>
          <Link to="/admin/inbox">
            {t('admin.home.unread')}: {unread}
          </Link>
        </p>
      )}
      {ADMIN_NAV.map((group) => (
        <section key={group.label} className={styles.group} aria-labelledby={`g-${group.label}`}>
          <Heading level={2} id={`g-${group.label}`}>
            {t(group.label)}
          </Heading>
          <ul className={styles.grid}>
            {group.items.map((item) => (
              <li key={item.href}>
                <Link className={styles.card} to={item.href}>
                  {t(item.label)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </AdminPage>
  );
}
