import { Button, Field, Heading, Input, PasswordInput } from '@mond-design-system/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router';
import { useSession } from '@/lib/session/session';
import { useSignIn } from '../api/auth';
import { safeNext } from '../lib/safeNext';
import styles from './LoginPage.module.css';

export function LoginPage() {
  const { t } = useTranslation();
  const [search] = useSearchParams();
  const session = useSession();
  const signIn = useSignIn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (session.status === 'signedIn' && session.isAdmin) return <Navigate to={safeNext(search.get('next'))} replace />;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    signIn.mutate({ email, password });
  }

  return (
    <main id="main" className={styles.page}>
      <title>{t('admin.login.title')}</title>
      <meta name="robots" content="noindex" />
      <form className={styles.card} onSubmit={onSubmit}>
        <Heading level={1}>{t('admin.login.title')}</Heading>
        <Field label={t('admin.login.email')} required>
          <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label={t('admin.login.password')} required>
          <PasswordInput
            autoComplete="current-password"
            showLabel={t('admin.login.show')}
            hideLabel={t('admin.login.hide')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        {signIn.isError && (
          <p role="alert" className={styles.error}>
            {t('admin.login.failed')}
          </p>
        )}
        <Button type="submit" variant="primary" loading={signIn.isPending || session.status === 'loading'} fullWidth>
          {t('admin.login.submit')}
        </Button>
      </form>
    </main>
  );
}
