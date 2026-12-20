import { Button, Spinner } from '@mond-design-system/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';
import { decideGate } from '@/lib/session/decideGate';
import { useSession } from '@/lib/session/session';
import { useSignOut } from '../api/auth';
import styles from './RequireAdmin.module.css';

/** UI gate only; RLS is the real guard. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const session = useSession();
  const location = useLocation();
  const gate = decideGate(session);

  if (gate === 'wait')
    return (
      <div className={styles.center}>
        <Spinner label={t('a11y.loading')} />
      </div>
    );
  if (gate === 'login') {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/admin/login?next=${next}`} replace />;
  }
  if (gate === 'denied') return <Denied />;
  return <>{children}</>;
}

function Denied() {
  const { t } = useTranslation();
  const signOut = useSignOut();
  return (
    <main id="main" className={styles.center}>
      <h1>{t('admin.login.denied')}</h1>
      <p>{t('admin.login.deniedBody')}</p>
      <Button onClick={() => signOut.mutate()} loading={signOut.isPending}>
        {t('admin.signOut')}
      </Button>
    </main>
  );
}

export function SignOutButton() {
  const { t } = useTranslation();
  const signOut = useSignOut();
  return (
    <Button variant="ghost" size="sm" onClick={() => signOut.mutate()} loading={signOut.isPending}>
      {t('admin.signOut')}
    </Button>
  );
}
