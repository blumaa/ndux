import { cx, Heading, Spinner } from '@mond-design-system/react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './AdminPage.module.css';

interface AdminPageProps {
  title: string;
  intro?: string;
  back?: ReactNode;
  /** Full width (calendar). Default caps line length for forms. */
  wide?: boolean;
  children: ReactNode;
}

/** Admin screen frame: title, optional intro + back link. */
export function AdminPage({ title, intro, back, wide = false, children }: AdminPageProps) {
  return (
    <div className={cx(styles.page, wide && styles.wide)}>
      <title>{`${title} · Admin`}</title>
      {back}
      <Heading level={1}>{title}</Heading>
      {intro && <p className={styles.intro}>{intro}</p>}
      {children}
    </div>
  );
}

/** Loading spinner or load error for a query; renders children with data once ready. */
export function QueryView<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  const { t } = useTranslation();
  if (query.isPending) return <Spinner label={t('a11y.loading')} />;
  if (query.isError)
    return (
      <p role="alert" className={styles.error}>
        {t('admin.error.loadFailed', { message: query.error.message })}
      </p>
    );
  return <>{children(query.data)}</>;
}
