import { Button, ConfirmDialog, Spinner } from '@mond-design-system/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { useSiteContent } from '@/api/content';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { telHref } from '@/lib/contactLinks';
import { useLang, useLangPath, useLocalize } from '@/lib/i18n/useLang';
import type { ManagedBooking } from '../api/booking';
import { useBookingInfo, useCancelBooking, useManagedBooking, useReschedule } from '../api/hooks';
import { SlotPicker } from '../components/SlotPicker/SlotPicker';
import { bookingErrorKey, isSlotLost, readToken } from '../lib/errors';
import { formatWhen } from '@/lib/date';
import type { Slot } from '../lib/time';
import { BookingFrame } from './BookingFrame';
import styles from './BookPage.module.css';

/** /manage#t=<token>: the token is the only credential (no account), kept out of server logs by the fragment. */
export function ManagePage() {
  const { t } = useTranslation();
  const token = readToken(useLocation().hash);
  const path = useLangPath();
  return (
    <BookingFrame title={t('booking.manage.title')}>
      {token ? (
        <ManageBooking token={token} />
      ) : (
        <div className={styles.stack}>
          <p className={styles.notice}>{t('booking.manage.noToken')}</p>
          <div>
            <ButtonLink to={path('book')} variant="primary" shape="pill">
              {t('nav.book')}
            </ButtonLink>
          </div>
        </div>
      )}
    </BookingFrame>
  );
}

function ManageBooking({ token }: { token: string }) {
  const { t } = useTranslation();
  const booking = useManagedBooking(token);
  const info = useBookingInfo();
  if (booking.isPending || info.isPending) return <Spinner label={t('a11y.loading')} />;
  if (booking.isError) return <p role="alert">{t(bookingErrorKey(booking.error))}</p>;
  if (info.isError) return <p role="alert">{t('booking.error.network')}</p>;
  return <ManageView token={token} booking={booking.data} timeZone={info.data.timeZone} horizonDays={info.data.horizonDays} />;
}

interface ViewProps {
  token: string;
  booking: ManagedBooking;
  timeZone: string;
  horizonDays: number;
}

function ManageView({ token, booking, timeZone, horizonDays }: ViewProps) {
  const { t } = useTranslation();
  const lang = useLang();
  const l = useLocalize();
  const path = useLangPath();
  const { settings } = useSiteContent();
  const cancel = useCancelBooking(token, booking.serviceId);
  const reschedule = useReschedule(token, booking.serviceId);
  const [asking, setAsking] = useState(false);
  const [moving, setMoving] = useState(false);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [moved, setMoved] = useState(false);
  const active = booking.status === 'confirmed';

  function confirmMove() {
    if (!slot) return;
    reschedule.mutate(slot.start, {
      onSuccess: () => {
        setMoving(false);
        setSlot(null);
        setMoved(true);
      },
      onError: (e) => {
        if (isSlotLost(e)) setSlot(null);
      },
    });
  }

  return (
    <div className={styles.stack}>
      {moved && <p role="status" className={styles.alert}>{t('booking.manage.moved')}</p>}
      <dl className={styles.summary}>
        <dt>{t('booking.done.service')}</dt>
        <dd>{l(booking.serviceName)}</dd>
        <dt>{t('booking.done.when')}</dt>
        <dd>{formatWhen(booking.start, lang, timeZone)}</dd>
        <dt>{t('booking.manage.status')}</dt>
        <dd>{t(`booking.status.${booking.status}`)}</dd>
      </dl>

      {!active && (
        <div>
          <ButtonLink to={path('book')} variant="primary" shape="pill">
            {t('booking.manage.bookAgain')}
          </ButtonLink>
        </div>
      )}

      {active && !booking.canCancel && (
        <p className={styles.notice}>
          {t('booking.manage.tooLate')} <a href={telHref(settings.phone)}>{settings.phone}</a>
        </p>
      )}

      {active && booking.canCancel && !moving && (
        <div className={styles.actions}>
          <Button variant="primary" shape="pill" onClick={() => setMoving(true)}>
            {t('booking.manage.reschedule')}
          </Button>
          <Button variant="danger" shape="pill" onClick={() => setAsking(true)}>
            {t('booking.manage.cancel')}
          </Button>
        </div>
      )}

      {moving && (
        <section className={styles.stack} aria-labelledby="reschedule-title">
          <h2 id="reschedule-title" className={styles.lead}>
            {t('booking.manage.pickNew')}
          </h2>
          <SlotPicker
            serviceId={booking.serviceId}
            timeZone={timeZone}
            horizonDays={horizonDays}
            value={slot}
            onChange={(s) => {
              setSlot(s);
              reschedule.reset();
            }}
          />
          {reschedule.isError && (
            <p role="alert" className={styles.error}>
              {t(bookingErrorKey(reschedule.error))}
            </p>
          )}
          <div className={styles.actions}>
            <Button variant="primary" shape="pill" disabled={!slot} loading={reschedule.isPending} onClick={confirmMove}>
              {t('booking.manage.confirmMove')}
            </Button>
            <Button variant="ghost" shape="pill" onClick={() => setMoving(false)}>
              {t('booking.manage.keep')}
            </Button>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        onConfirm={() => cancel.mutateAsync()}
        title={t('booking.manage.cancelTitle')}
        description={t('booking.manage.cancelBody', { when: formatWhen(booking.start, lang, timeZone) })}
        confirmLabel={t('booking.manage.cancel')}
        cancelLabel={t('booking.manage.keep')}
        tone="danger"
        errorMessage={() => t(bookingErrorKey(cancel.error))}
      />
    </div>
  );
}
