import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useRouteFocus } from '@/lib/useRouteFocus';
import styles from './AdminLayout.module.css';

interface AdminLayoutProps {
  nav: ReactNode;
  actions: ReactNode;
}

/** Admin frame: top bar, side nav slot, main. noindex on every admin URL. Slots filled in app/. */
export function AdminLayout({ nav, actions }: AdminLayoutProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  useRouteFocus('main');
  return (
    <div className={styles.shell}>
      <meta name="robots" content="noindex" />
      <a className={styles.skip} href="#main">
        {t('a11y.skipToContent')}
      </a>
      <header className={styles.bar}>
        <Link to="/admin" className={styles.brand}>
          {t('admin.title')}
        </Link>
        <span className={styles.actions}>
          <Link to="/en">{t('admin.viewSite')}</Link>
          {actions}
        </span>
      </header>
      <details className={styles.mobileNav} key={pathname}>
        <summary>{t('a11y.openMenu')}</summary>
        {nav}
      </details>
      <aside className={styles.side}>{nav}</aside>
      <main id="main" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}
