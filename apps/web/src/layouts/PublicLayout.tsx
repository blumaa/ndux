import type { ReactNode } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useRouteFocus } from '@/lib/useRouteFocus';
import styles from './PublicLayout.module.css';

interface PublicLayoutProps {
  header: ReactNode;
  footer: ReactNode;
}

/** Page frame: skip link, header slot, main landmark, footer slot. Slots filled in app/ so layouts never import features. */
export function PublicLayout({ header, footer }: PublicLayoutProps) {
  const { t } = useTranslation();
  useRouteFocus('main');
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">
        {t('a11y.skipToContent')}
      </a>
      {header}
      <main id="main" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      {footer}
      <ScrollRestoration />
    </div>
  );
}
