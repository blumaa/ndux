import { Button, Spinner } from '@mond-design-system/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useSiteContent } from '@/api/content';
import { useLang, useLocalize } from '@/lib/i18n/useLang';
import type { Booked } from '../api/booking';
import { useBook, useBookingInfo } from '../api/hooks';
import { Confirmation } from '../components/Confirmation/Confirmation';
import { DetailsStep } from '../components/DetailsStep/DetailsStep';
import { EMPTY_DETAILS, type Details } from '../components/DetailsStep/detailsSchema';
import { ServiceStep } from '../components/ServiceStep/ServiceStep';
import { SlotPicker } from '../components/SlotPicker/SlotPicker';
import { StepHeader } from '../components/StepHeader/StepHeader';
import { bookingErrorKey, isSlotLost } from '../lib/errors';
import { formatWhen } from '@/lib/date';
import type { Slot } from '../lib/time';
import { BookingFrame } from './BookingFrame';
import styles from './BookPage.module.css';

type Step = 'service' | 'time' | 'details';
const STEPS: Step[] = ['service', 'time', 'details'];
const TOTAL = 4;

/** Guest booking: service, time, details, done. `?service=<slug>` preselects (links from service pages). */
export function BookPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const l = useLocalize();
  const info = useBookingInfo();
  const services = useSiteContent().services.filter((s) => s.bookable);
  const [params] = useSearchParams();
  const preset = services.find((s) => s.slug === params.get('service'))?.id ?? null;

  const [serviceId, setServiceId] = useState<string | null>(preset);
  const [step, setStep] = useState<Step>(preset ? 'time' : 'service');
  const [slot, setSlot] = useState<Slot | null>(null);
  const [details, setDetails] = useState(EMPTY_DETAILS);
  const [slotLost, setSlotLost] = useState(false);
  const [booked, setBooked] = useState<{ result: Booked; slot: Slot } | null>(null);
  const book = useBook();

  const service = services.find((s) => s.id === serviceId);
  const serviceName = service ? l(service.name) : '';

  if (info.isPending) return <BookingFrame title={t('booking.title')}><Spinner label={t('a11y.loading')} /></BookingFrame>;
  if (info.isError) return <BookingFrame title={t('booking.title')}><p role="alert">{t('booking.error.network')}</p></BookingFrame>;
  const { timeZone, horizonDays, enabled, policy } = info.data;
  if (!enabled || services.length === 0) {
    return <BookingFrame title={t('booking.title')}><p className={styles.notice}>{t('booking.closed')}</p></BookingFrame>;
  }

  if (booked && service) {
    return (
      <BookingFrame title={t('booking.title')}>
        <StepHeader step={TOTAL} total={TOTAL} title={t('booking.steps.done')} />
        <Confirmation
          bookingId={booked.result.bookingId}
          manageToken={booked.result.manageToken}
          serviceName={serviceName}
          slot={booked.slot}
          timeZone={timeZone}
        />
      </BookingFrame>
    );
  }

  const index = STEPS.indexOf(step);
  const back = index > 0 ? () => setStep(STEPS[index - 1] as Step) : undefined;

  function submit(d: Details, turnstileToken: string) {
    if (!serviceId || !slot) return;
    const chosen = slot;
    book.mutate(
      { serviceId, start: chosen.start, ...d, turnstileToken },
      {
        onSuccess: (result) => setBooked({ result, slot: chosen }),
        onError: (e) => {
          if (!isSlotLost(e)) return;
          setSlot(null);
          setSlotLost(true);
          setStep('time');
        },
      },
    );
  }

  return (
    <BookingFrame title={t('booking.title')}>
      <StepHeader step={index + 1} total={TOTAL} title={t(`booking.steps.${step}`)} onBack={back} />

      {step === 'service' && (
        <ServiceStep
          services={services}
          value={serviceId}
          onChange={(id) => {
            if (id !== serviceId) setSlot(null);
            setServiceId(id);
            setStep('time');
          }}
        />
      )}

      {step === 'time' && serviceId && (
        <div className={styles.stack}>
          <p className={styles.lead}>{serviceName}</p>
          {slotLost && (
            <p role="alert" className={styles.alert}>
              {t('booking.error.slot_taken')}
            </p>
          )}
          <SlotPicker
            serviceId={serviceId}
            timeZone={timeZone}
            horizonDays={horizonDays}
            value={slot}
            onChange={(s) => {
              setSlot(s);
              setSlotLost(false);
              book.reset();
            }}
          />
          <div className={styles.next}>
            <Button variant="primary" shape="pill" disabled={!slot} onClick={() => setStep('details')}>
              {t('booking.continue')}
            </Button>
          </div>
        </div>
      )}

      {step === 'details' && slot && (
        <div className={styles.stack}>
          <p className={styles.lead}>
            {serviceName} · <time dateTime={slot.start}>{formatWhen(slot.start, lang, timeZone)}</time>
          </p>
          <DetailsStep
            values={details}
            onValues={setDetails}
            policy={policy}
            pending={book.isPending}
            error={book.isError && !isSlotLost(book.error) ? t(bookingErrorKey(book.error)) : null}
            onSubmit={submit}
          />
        </div>
      )}
    </BookingFrame>
  );
}
