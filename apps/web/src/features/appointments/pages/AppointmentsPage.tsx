import { ConfirmDialog, useToast } from '@mond-design-system/react';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { useUiLang } from '@/lib/i18n/useLang';
import { useBookingZone, useCalendarStatus, useFeed, useMoveAppointment, useRemoveBlock } from '../api/hooks';
import { AppointmentsCalendar, EVENT_CLASSES } from '../components/AppointmentsCalendar/AppointmentsCalendar';
import { toEvents, type EventKind } from '../lib/events';
import type { Span } from '../lib/range';
import { useErrorText } from '../lib/useErrorText';
import styles from './AppointmentsPage.module.css';

function SyncBanners() {
  const { t } = useTranslation();
  const { data } = useCalendarStatus();
  if (!data) return null;
  return (
    <>
      {data.status === 'reauth_required' && (
        <p role="alert" className={styles.banner}>
          <Link to="/admin/booking-settings">{t('admin.calendar.reauth')}</Link>
        </p>
      )}
      {data.needsReview > 0 && (
        <p role="status" className={styles.banner}>
          {t('admin.appt.reviewCount', { count: data.needsReview })}
        </p>
      )}
    </>
  );
}

export function AppointmentsPage() {
  const { t } = useTranslation();
  const lang = useUiLang();
  const navigate = useNavigate();
  const { toast } = useToast();
  const errorText = useErrorText();
  const zone = useBookingZone();
  const [span, setSpan] = useState<Span | null>(null);
  const feed = useFeed(span);
  const move = useMoveAppointment();
  const removeBlock = useRemoveBlock();
  const [doomedBlock, setDoomedBlock] = useState<string | null>(null);

  const events = useMemo(
    () =>
      feed.data
        ? toEvents(feed.data, { lang, labels: { busy: t('admin.appt.busy'), timeOff: t('admin.appt.timeOff') }, classes: EVENT_CLASSES })
        : [],
    [feed.data, lang, t],
  );

  const open = (kind: EventKind, id: string) => {
    if (kind === 'booking') void navigate(`/admin/appointments/${id}`);
    else setDoomedBlock(id);
  };

  const select = ({ start, end }: Span) => void navigate(`/admin/appointments/new?${new URLSearchParams({ start, end })}`);

  const moveTo = (id: string, start: string) =>
    move.mutateAsync({ id, start }).then(
      () => toast({ title: t('admin.appt.moved'), tone: 'success' }),
      (error: unknown) => {
        toast({ title: errorText(error), tone: 'danger' });
        throw error;
      },
    );

  return (
    <AdminPage title={t('admin.resource.appointments')} intro={t('admin.appt.intro')} wide>
      <SyncBanners />
      <QueryView query={zone}>
        {(timeZone) => (
          <>
            <div className={styles.bar}>
              <p className={styles.zone}>{t('admin.appt.zoneNote', { zone: timeZone })}</p>
              <ButtonLink to="/admin/appointments/new" iconLeft={<Plus aria-hidden="true" size={16} />}>
                {t('admin.appt.new')}
              </ButtonLink>
            </div>
            <AppointmentsCalendar
              events={events}
              timeZone={timeZone}
              lang={lang}
              onRange={setSpan}
              onSelect={select}
              onOpen={open}
              onMove={moveTo}
            />
          </>
        )}
      </QueryView>
      {feed.isError && (
        <p role="alert" className={styles.banner}>
          {t('admin.error.loadFailed', { message: feed.error.message })}
        </p>
      )}
      <ConfirmDialog
        target={doomedBlock}
        onClose={() => setDoomedBlock(null)}
        onConfirm={(id) => removeBlock.mutateAsync(id)}
        title={t('admin.appt.removeBlockTitle')}
        description={t('admin.appt.removeBlockBody')}
        confirmLabel={t('admin.appt.removeBlock')}
        cancelLabel={t('admin.action.cancel')}
        tone="danger"
        errorMessage={(message) => t('admin.error.saveFailed', { message })}
      />
    </AdminPage>
  );
}
