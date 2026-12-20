import { Button, Heading } from '@mond-design-system/react';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { formatWhen } from '@/lib/date';
import { useUiLang } from '@/lib/i18n/useLang';
import { localize } from '@/lib/localize';
import { useAppointment, useBookingZone, useClearReview, useHistory } from '../api/hooks';
import { HistoryList } from '../components/HistoryList/HistoryList';
import { MoveForm } from '../components/MoveForm/MoveForm';
import { StatusActions } from '../components/StatusActions/StatusActions';
import { clientPath } from '../lib/paths';
import type { Appointment } from '../lib/types';
import styles from './AppointmentPage.module.css';

function Detail({ appt, timeZone }: { appt: Appointment; timeZone: string }) {
  const { t } = useTranslation();
  const lang = useUiLang();
  const clear = useClearReview();
  const history = useHistory(appt.clientKey);
  const booked = appt.status === 'confirmed';

  return (
    <>
      {appt.needsReview && (
        <div role="alert" className={styles.review}>
          <p>{t('admin.appt.needsReview')}</p>
          <Button size="sm" variant="secondary" disabled={clear.isPending} onClick={() => clear.mutate(appt.id)}>
            {t('admin.appt.clearReview')}
          </Button>
        </div>
      )}
      <dl className={styles.facts}>
        <dt>{t('admin.appt.when')}</dt>
        <dd>{formatWhen(appt.start, lang, timeZone)}</dd>
        <dt>{t('admin.appt.service')}</dt>
        <dd>{localize(appt.serviceName, lang)}</dd>
        <dt>{t('admin.appt.status')}</dt>
        <dd>
          {t(`admin.appt.statusName.${appt.status}`)}
          {appt.firstVisit && ` · ${t('admin.appt.firstVisit')}`}
        </dd>
        <dt>{t('admin.appt.source')}</dt>
        <dd>{t(`admin.appt.sourceName.${appt.source}`)}</dd>
        <dt>{t('admin.clients.contact')}</dt>
        <dd className={styles.contact}>
          {appt.email && <a href={`mailto:${appt.email}`}>{appt.email}</a>}
          {appt.phone && <a href={`tel:${appt.phone}`}>{appt.phone}</a>}
          <Link to={clientPath(appt.clientKey)}>{t('admin.appt.viewClient')}</Link>
        </dd>
        {appt.notes && (
          <>
            <dt>{t('admin.appt.notes')}</dt>
            <dd className={styles.notes}>{appt.notes}</dd>
          </>
        )}
      </dl>
      <StatusActions id={appt.id} status={appt.status} />
      {booked && <MoveForm key={appt.start} id={appt.id} start={appt.start} timeZone={timeZone} />}
      <section className={styles.section}>
        <Heading level={2}>{t('admin.appt.history')}</Heading>
        <QueryView query={history}>
          {(all) => <HistoryList items={all.filter((a) => a.id !== appt.id)} timeZone={timeZone} />}
        </QueryView>
      </section>
    </>
  );
}

export function AppointmentPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const appt = useAppointment(id);
  const zone = useBookingZone();

  return (
    <AdminPage
      title={appt.data?.name ?? t('admin.appt.detail')}
      back={
        <ButtonLink to="/admin/appointments" variant="ghost" size="sm" iconLeft={<ArrowLeft aria-hidden="true" size={16} />}>
          {t('admin.resource.appointments')}
        </ButtonLink>
      }
    >
      <QueryView query={appt}>{(a) => <QueryView query={zone}>{(tz) => <Detail appt={a} timeZone={tz} />}</QueryView>}</QueryView>
    </AdminPage>
  );
}
