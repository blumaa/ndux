import { Button, Heading, useToast } from '@mond-design-system/react';
import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { QueryView } from '@/components/AdminPage/AdminPage';
import { formatWhen } from '@/lib/date';
import { useUiLang } from '@/lib/i18n/useLang';
import { useBookingZone, useCalendarStatus, useStartCalendarConnect } from '../../api/hooks';
import type { CalendarStatus } from '../../lib/types';
import { useErrorText } from '../../lib/useErrorText';
import styles from './CalendarConnection.module.css';

/** OAuth callback lands on `?calendar=connected|error&reason=`: toast once, then clean the URL. */
function useOAuthResult() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [search, setSearch] = useSearchParams();
  const result = search.get('calendar');
  const reason = search.get('reason') ?? '';
  // StrictMode runs effects twice in dev: remember the handled result so one redirect = one toast.
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!result || handled.current === `${result}:${reason}`) return;
    handled.current = `${result}:${reason}`;
    if (result === 'connected') toast({ title: t('admin.calendar.connectedToast'), tone: 'success' });
    else toast({ title: t('admin.calendar.errorToast', { reason }), tone: 'danger' });
    setSearch({}, { replace: true });
  }, [result, reason, setSearch, t, toast]);
}

function Status({ status, timeZone }: { status: CalendarStatus; timeZone: string }) {
  const { t } = useTranslation();
  const lang = useUiLang();
  if (status.status === 'disconnected') return <p className={styles.text}>{t('admin.calendar.disconnected')}</p>;
  return (
    <>
      {status.status === 'reauth_required' ? (
        <p role="alert" className={styles.warn}>
          {t('admin.calendar.reauth')}
        </p>
      ) : (
        <p className={styles.text}>{t('admin.calendar.connected')}</p>
      )}
      <p className={styles.meta}>
        {status.lastSyncedAt
          ? t('admin.calendar.lastSync', { when: formatWhen(status.lastSyncedAt, lang, timeZone) })
          : t('admin.calendar.never')}
      </p>
      {status.pending > 0 && <p className={styles.meta}>{t('admin.calendar.pending', { count: status.pending })}</p>}
      {status.failing > 0 && <p className={styles.warn}>{t('admin.calendar.failing', { count: status.failing })}</p>}
    </>
  );
}

/** Google Calendar link: status, sync health, connect / reconnect. */
export function CalendarConnection() {
  const { t } = useTranslation();
  const errorText = useErrorText();
  const status = useCalendarStatus();
  const zone = useBookingZone();
  const connect = useStartCalendarConnect();
  const titleId = useId();
  useOAuthResult();

  const start = () => connect.mutate(undefined, { onSuccess: (url) => window.location.assign(url) });

  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <Heading level={2} id={titleId}>
        {t('admin.calendar.title')}
      </Heading>
      <QueryView query={status}>
        {(s) => (
          <QueryView query={zone}>
            {(timeZone) => (
              <>
                <Status status={s} timeZone={timeZone} />
                <div>
                  <Button variant={s.status === 'connected' ? 'secondary' : 'primary'} disabled={connect.isPending} onClick={start}>
                    {s.status === 'disconnected' ? t('admin.calendar.connect') : t('admin.calendar.reconnect')}
                  </Button>
                </div>
              </>
            )}
          </QueryView>
        )}
      </QueryView>
      {connect.isError && (
        <p role="alert" className={styles.warn}>
          {errorText(connect.error)}
        </p>
      )}
    </section>
  );
}
